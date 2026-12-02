// ══════════════════════════════════════════════════════════
//  Logi AI Prompt Builder — Overlay Logic
//  Matches original Logi AI Prompt Builder UX
// ══════════════════════════════════════════════════════════

const LENGTH_SUFFIX = {
  short:   'Keep the response short and concise — ideally 1–2 sentences.',
  medium:  'Aim for a medium-length response of 1–2 paragraphs.',
  long:    'Provide a thorough, detailed, and comprehensive response.',
  bullets: 'Format the response as clear bullet points.'
};

const TONE_SUFFIX = {
  professional: 'Use a professional and polished tone.',
  casual:       'Use a casual, relaxed, conversational tone.',
  friendly:     'Use a warm and friendly tone.',
  formal:       'Use a formal and structured tone.',
  concise:      'Be as direct and concise as possible — no filler.',
  humorous:     'Use a light, witty, and slightly humorous tone.'
};

// ─── State ───
let ov = {
  prompts:   [],
  settings:  null,
  activeId:  null,
  streaming: false,
  output:    ''
};

// ─── Load from shared localStorage ───
function load() {
  const rawPrompts = localStorage.getItem('logi_prompts');
  if (rawPrompts === null && typeof DEFAULT_PROMPTS !== 'undefined') {
    ov.prompts = [...DEFAULT_PROMPTS];
    localStorage.setItem('logi_prompts', JSON.stringify(ov.prompts));
  } else {
    ov.prompts = JSON.parse(rawPrompts || '[]');
  }
  ov.settings = JSON.parse(localStorage.getItem('logi_settings') || 'null');
  if (typeof migrateGeminiSettings === 'function') {
    ov.settings = migrateGeminiSettings(ov.settings);
  }
}

// ─── Build Recipes sidebar ───
function buildRecipeList() {
  const list = document.getElementById('recipe-list');
  if (!ov.prompts.length) {
    list.innerHTML = `<div style="padding:12px 10px;font-size:12px;color:var(--text-3);line-height:1.6">
      No recipes yet.<br>
      <a onclick="openNewRecipeModal()" style="color:var(--teal);cursor:pointer">＋ Add your first recipe</a><br><br>
      Or <a onclick="openMainApp()" style="color:var(--teal);cursor:pointer">open the full app</a> to import built-in recipes.
    </div>`;
    return;
  }

  list.innerHTML = ov.prompts.map(p => `
    <div class="recipe-item ${p.id === ov.activeId ? 'active' : ''}"
         id="ritem-${p.id}" onclick="selectRecipe('${p.id}')">
      <span class="recipe-icon">${p.icon || '📝'}</span>
      <span class="recipe-name">${escHtml(p.name)}</span>
      ${!p.builtIn ? `<button class="recipe-delete" onclick="deleteRecipe(event,'${p.id}')" title="Delete">✕</button>` : ''}
    </div>
  `).join('');
}

// ─── Select a Recipe ───
function selectRecipe(id) {
  ov.activeId = id;
  const p = ov.prompts.find(x => x.id === id);
  if (!p) return;

  // Highlight in sidebar
  document.querySelectorAll('.recipe-item').forEach(el => el.classList.remove('active'));
  const el = document.getElementById('ritem-' + id);
  if (el) el.classList.add('active');

  // Show instructions
  const tmpl = p.template || '';
  // Extract the instruction part (everything, shown as-is)
  const displayText = tmpl.length > 120 ? tmpl.slice(0, 120) + '…' : tmpl;
  document.getElementById('instruction-display').textContent = `"${displayText}"`;
  document.getElementById('instruction-edit').value = tmpl;

  // Close output if open
  closeOutput();

  // Focus text input
  document.getElementById('overlay-input').focus();
}

// ─── Edit Instructions (pencil button) ───
function toggleEditInstructions() {
  const display = document.getElementById('instruction-display');
  const edit    = document.getElementById('instruction-edit');
  const btn     = document.getElementById('edit-instr-btn');

  if (edit.style.display === 'block') {
    saveInstructionEdit();
  } else {
    // Enter edit mode
    display.style.display = 'none';
    edit.style.display    = 'block';
    btn.textContent       = '✓';
    btn.title             = 'Done editing';
    edit.focus();
    edit.setSelectionRange(edit.value.length, edit.value.length);
  }
}

function saveInstructionEdit() {
  const display = document.getElementById('instruction-display');
  const edit    = document.getElementById('instruction-edit');
  const btn     = document.getElementById('edit-instr-btn');

  const newTemplate = edit.value.trim();

  if (ov.activeId && newTemplate) {
    // Save to localStorage
    const idx = ov.prompts.findIndex(p => p.id === ov.activeId);
    if (idx >= 0) {
      ov.prompts[idx].template = newTemplate;
      localStorage.setItem('logi_prompts', JSON.stringify(ov.prompts));
    }
    const short = newTemplate.length > 120 ? newTemplate.slice(0, 120) + '…' : newTemplate;
    display.textContent = `"${short}"`;
  }

  display.style.display = 'block';
  edit.style.display    = 'none';
  btn.textContent       = '✏️';
  btn.title             = 'Edit instruction';
}

// ─── Check Config ───
function checkConfig() {
  const s = ov.settings;
  const provider = s?.provider || 'gemini';
  const key = s?.[`${provider}Key`];
  const noConf = document.getElementById('no-config');
  const dot    = document.getElementById('sdot');

  if (!key) {
    noConf.style.display = 'flex';
    dot.className = 'sdot';
    setStatus('No API key — open Settings');
    return false;
  }
  noConf.style.display = 'none';
  dot.className = 'sdot on';
  const names = { gemini: 'Gemini', openai: 'OpenAI', anthropic: 'Anthropic' };
  setStatus(`${names[provider] || provider} · ${s[`${provider}Model`]?.split('-').slice(0,3).join('-') || ''}`);
  return true;
}

// ─── Handle URL params from AutoHotkey ───
function handleParams() {
  const params  = new URLSearchParams(window.location.search);
  const text    = params.get('text');
  const promptId = params.get('prompt');

  if (text) document.getElementById('overlay-input').value = decodeURIComponent(text);
  if (promptId) setTimeout(() => selectRecipe(promptId), 60);
  else if (ov.prompts.length) setTimeout(() => selectRecipe(ov.prompts[0].id), 60);
}

// ─── Run Prompt ───
async function runPrompt() {
  if (ov.streaming) { stopStream(); return; }

  // Refresh settings/prompts in case they were just updated in the Settings tab
  load();

  const inputText = document.getElementById('overlay-input').value.trim();
  const p = ov.prompts.find(x => x.id === ov.activeId);
  if (!p) { setStatus('⚠️ Pick a recipe first'); return; }
  if (!checkConfig()) return;

  const s = ov.settings;
  const provider   = s.provider || 'gemini';
  const apiKey     = s[`${provider}Key`];
  const model      = s[`${provider}Model`];
  const sysPrompt  = s.systemPrompt || '';
  const maxTokens  = parseInt(s.maxTokens || 2048);

  const length = document.getElementById('length-select').value;
  const tone   = document.getElementById('tone-select').value;

  // Build final prompt
  let template = document.getElementById('instruction-edit').value.trim() || p.template;
  let finalPrompt = template;
  finalPrompt = finalPrompt.replace(/{{selected_text}}/g, inputText || '[no text provided]');
  finalPrompt = finalPrompt.replace(/{{clipboard}}/g,     inputText || '[no text provided]');
  finalPrompt = finalPrompt.replace(/{{custom_input}}/g,  inputText || '[no text provided]');

  // If template doesn't contain the variable, append the input
  if (!template.includes('{{') && inputText) {
    finalPrompt += '\n\n' + inputText;
  }

  // Append Length + Tone modifiers
  const styleMods = [LENGTH_SUFFIX[length], TONE_SUFFIX[tone]].filter(Boolean).join(' ');
  if (styleMods) finalPrompt += '\n\n' + styleMods;

  // Show output overlay
  const outputOverlay = document.getElementById('output-overlay');
  const outputEl      = document.getElementById('output-text');
  document.getElementById('output-recipe-label').textContent = `${p.icon || '✨'} ${p.name}`;
  document.getElementById('output-input-text').textContent = inputText || '(No input text provided)';
  outputEl.innerHTML  = '<span class="cursor"></span>';
  outputOverlay.classList.add('visible');

  // Update UI
  ov.streaming = true;
  ov.output    = '';
  const btn = document.getElementById('send-btn');
  btn.textContent = '⏹';
  btn.classList.add('streaming');
  setStatus(`Generating…`);

  try {
    const stream = streamAI(finalPrompt, { provider, model, apiKey, systemPrompt: sysPrompt, maxTokens });
    for await (const chunk of stream) {
      ov.output += chunk;
      outputEl.innerHTML = escHtml(ov.output) + '<span class="cursor"></span>';
      document.querySelector('.output-scroll').scrollTop = 99999;
    }
    outputEl.innerHTML = escHtml(ov.output);
    setStatus('Done ✓');
    saveHistory(p, inputText, ov.output, provider, model);
  } catch (err) {
    outputEl.innerHTML = `<span style="color:#ef4444">⚠️ ${escHtml(err.message)}</span>`;
    setStatus('Error — check API key');
  } finally {
    ov.streaming = false;
    btn.textContent = '▶';
    btn.classList.remove('streaming');
  }
}

function stopStream() {
  ov.streaming = false;
  document.getElementById('send-btn').textContent = '▶';
  document.getElementById('send-btn').classList.remove('streaming');
  setStatus('Stopped');
}

function closeOutput() {
  document.getElementById('output-overlay').classList.remove('visible');
}

function copyOutput() {
  navigator.clipboard.writeText(ov.output).then(() => setStatus('Copied!'));
}

// ─── New Recipe Modal ───
function openNewRecipeModal() {
  document.getElementById('new-icon').value     = '✨';
  document.getElementById('new-name').value     = '';
  document.getElementById('new-template').value = '';
  document.getElementById('new-category').value = '';
  document.getElementById('recipe-modal').classList.add('open');
  setTimeout(() => document.getElementById('new-name').focus(), 50);
}

function closeRecipeModal() {
  document.getElementById('recipe-modal').classList.remove('open');
}

function saveNewRecipe() {
  const name     = document.getElementById('new-name').value.trim();
  const template = document.getElementById('new-template').value.trim();
  if (!name)     { document.getElementById('new-name').focus(); return; }
  if (!template) { document.getElementById('new-template').focus(); return; }

  const recipe = {
    id:          'recipe-' + Date.now(),
    name,
    icon:        document.getElementById('new-icon').value.trim()     || '✨',
    category:    document.getElementById('new-category').value.trim() || 'Custom',
    description: `Recipe: ${name}`,
    template,
    builtIn:     false
  };

  ov.prompts.push(recipe);
  localStorage.setItem('logi_prompts', JSON.stringify(ov.prompts));
  closeRecipeModal();
  buildRecipeList();
  selectRecipe(recipe.id);
  setStatus(`"${name}" added!`);
}

function deleteRecipe(e, id) {
  e.stopPropagation();
  const p = ov.prompts.find(x => x.id === id);
  if (!confirm(`Delete recipe "${p?.name}"?`)) return;
  ov.prompts = ov.prompts.filter(x => x.id !== id);
  localStorage.setItem('logi_prompts', JSON.stringify(ov.prompts));
  if (ov.activeId === id) ov.activeId = null;
  buildRecipeList();
  document.getElementById('instruction-display').textContent = 'Select a recipe from the left to get started.';
  closeOutput();
}

// ─── AI Streaming (all 3 providers) ───
async function* streamAI(prompt, { provider, model, apiKey, systemPrompt, maxTokens }) {
  if (provider === 'gemini')    yield* streamGemini(prompt,    { model, apiKey, systemPrompt, maxTokens });
  else if (provider === 'openai')    yield* streamOpenAI(prompt,    { model, apiKey, systemPrompt, maxTokens });
  else if (provider === 'anthropic') yield* streamAnthropic(prompt, { model, apiKey, systemPrompt, maxTokens });
  else throw new Error('Unknown provider');
}

async function* streamGemini(prompt, { model, apiKey, systemPrompt, maxTokens }) {
  const body = { contents: [{ parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: maxTokens } };
  if (systemPrompt) body.systemInstruction = { parts: [{ text: systemPrompt }] };
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?key=${apiKey}&alt=sse`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error?.message || `Gemini ${r.status}`); }
  yield* parseSSE(r, j => j.candidates?.[0]?.content?.parts?.[0]?.text);
}

async function* streamOpenAI(prompt, { model, apiKey, systemPrompt, maxTokens }) {
  const msgs = []; if (systemPrompt) msgs.push({ role: 'system', content: systemPrompt }); msgs.push({ role: 'user', content: prompt });
  const r = await fetch('https://api.openai.com/v1/chat/completions',
    { method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages: msgs, stream: true, max_tokens: maxTokens }) });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error?.message || `OpenAI ${r.status}`); }
  yield* parseSSE(r, j => j.choices?.[0]?.delta?.content, '[DONE]');
}

async function* streamAnthropic(prompt, { model, apiKey, systemPrompt, maxTokens }) {
  let r;
  try { r = await fetch('http://localhost:3000/api/anthropic',
    { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey, model, prompt, systemPrompt, maxTokens }) }); }
  catch { throw new Error('Anthropic needs the local server (start.bat) to be running.'); }
  if (!r.ok) throw new Error(`Anthropic error ${r.status}`);
  yield* parseSSE(r, j => j.type === 'content_block_delta' ? j.delta?.text : null);
}

async function* parseSSE(resp, extract, doneSignal) {
  const reader = resp.body.getReader(); const dec = new TextDecoder(); let buf = '';
  while (true) {
    const { done, value } = await reader.read(); if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n'); buf = lines.pop();
    for (const l of lines) {
      if (!l.startsWith('data: ')) continue;
      const d = l.slice(6).trim();
      if (d === doneSignal) return;
      try { const j = JSON.parse(d); const t = extract(j); if (t) yield t; } catch {}
    }
  }
}

// ─── Helpers ───
function saveHistory(p, input, output, provider, model) {
  try {
    const h = JSON.parse(localStorage.getItem('logi_history') || '[]');
    h.unshift({ id: Date.now(), promptId: p.id, promptName: p.name, promptIcon: p.icon, provider, model, input, output, timestamp: new Date().toISOString() });
    localStorage.setItem('logi_history', JSON.stringify(h.slice(0, 50)));
  } catch {}
}

async function pasteClipboard() {
  try {
    const t = await navigator.clipboard.readText();
    document.getElementById('overlay-input').value = t;
    updateCharCount();
  } catch { setStatus('Paste failed — press Ctrl+V'); }
}

function clearInput() {
  document.getElementById('overlay-input').value = '';
  updateCharCount();
}

function updateCharCount() {
  const el = document.getElementById('char-count');
  if (!el) return;
  const n = document.getElementById('overlay-input').value.length;
  el.textContent = n.toLocaleString() + ' chars';
}

function handleKey(e) {
  updateCharCount();
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runPrompt(); }
}

function openMainApp() {
  window.open(window.location.href.replace(/\/overlay.*/, '/index.html'), '_blank');
}

function setStatus(msg) { document.getElementById('status-text').textContent = msg; }
function escHtml(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

// ─── Init ───
function init() {
  try {
    window.resizeTo(800, 736);
  } catch (err) {
    console.warn("Could not force window resize:", err);
  }

  load();
  buildRecipeList();
  checkConfig();
  handleParams();

  window.addEventListener('focus', () => {
    load();
    checkConfig();
    if (!document.getElementById('output-overlay').classList.contains('visible')) {
      buildRecipeList();
    }
  });

  document.getElementById('overlay-input').addEventListener('input', updateCharCount);
  document.getElementById('recipe-modal').addEventListener('click', e => { if (e.target === e.currentTarget) closeRecipeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeRecipeModal(); closeOutput(); } });
}

document.addEventListener('DOMContentLoaded', init);
