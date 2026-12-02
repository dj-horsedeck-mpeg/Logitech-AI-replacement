// ══════════════════════════════════════════════════
//  Logi AI Replacement — Core App Logic
//  Supports: Google Gemini, OpenAI, Anthropic
//  (DEFAULT_PROMPTS and migrateGeminiSettings live in scripts/defaults.js)
// ══════════════════════════════════════════════════

// ─── State ───
let state = {
  prompts: [],
  history: [],
  settings: {
    provider: 'gemini',
    geminiKey: '', geminiModel: 'gemini-3.5-flash',
    openaiKey: '', openaiModel: 'gpt-4o-mini',
    anthropicKey: '', anthropicModel: 'claude-3-5-sonnet-20241022',
    systemPrompt: '',
    maxTokens: 2048
  },
  activeCategory: 'All',
  searchQuery: '',
  isStreaming: false,
  currentOutput: '',
  currentHistoryEntry: null,
  editingPromptId: null
};

// ─── Storage ───
function loadState() {
  try {
    const prompts = JSON.parse(localStorage.getItem('logi_prompts') || 'null');
    const history = JSON.parse(localStorage.getItem('logi_history') || '[]');
    const settings = JSON.parse(localStorage.getItem('logi_settings') || 'null');

    if (prompts === null) {
      state.prompts = [...DEFAULT_PROMPTS];
      savePrompts();
    } else {
      state.prompts = prompts;
    }
    state.history = history;
    if (settings) state.settings = { ...state.settings, ...settings };
  } catch (e) {
    state.prompts = [...DEFAULT_PROMPTS];
  }
}

function savePrompts() {
  localStorage.setItem('logi_prompts', JSON.stringify(state.prompts));
}

function saveHistory() {
  localStorage.setItem('logi_history', JSON.stringify(state.history.slice(0, 50)));
}

function saveSettingsToStorage() {
  localStorage.setItem('logi_settings', JSON.stringify(state.settings));
}

// ─── Tab Switching ───
function switchTab(tab) {
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('tab-' + tab).classList.add('active');
  document.getElementById('nav-' + tab).classList.add('active');

  if (tab === 'history') renderHistory();
  if (tab === 'run') refreshRunSelect();
  if (tab === 'hotkeys') renderHotkeyTable();
}

// ─── Library Rendering ───
function renderPrompts() {
  const grid = document.getElementById('prompt-grid');
  const q = state.searchQuery.toLowerCase();
  const cat = state.activeCategory;

  const filtered = state.prompts.filter(p => {
    const matchQ = !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
    const matchC = cat === 'All' || p.category === cat;
    return matchQ && matchC;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
      <div class="empty-icon">🔍</div>
      <div class="empty-title">No prompts found</div>
      <div class="empty-desc">Try a different search or <a href="#" onclick="openNewPromptModal()">create a new prompt</a></div>
    </div>`;
    return;
  }

  grid.innerHTML = filtered.map(p => `
    <div class="prompt-card" title="${escHtml(p.description)}">
      <span class="card-icon">${p.icon || '📝'}</span>
      <div class="card-title">${escHtml(p.name)}</div>
      <div class="card-desc">${escHtml(p.description)}</div>
      <div class="card-footer">
        <span class="card-category ${p.builtIn ? 'card-built-in' : ''}">${p.builtIn ? '⭐ Built-in' : escHtml(p.category)}</span>
        <div class="card-actions">
          ${!p.builtIn ? `<button class="btn btn-ghost btn-sm btn-icon" onclick="editPrompt('${p.id}')" title="Edit">✏️</button>` : ''}
          ${!p.builtIn ? `<button class="btn btn-danger btn-sm btn-icon" onclick="deletePrompt('${p.id}')" title="Delete">🗑</button>` : ''}
          <button class="btn btn-primary btn-sm" onclick="runFromLibrary('${p.id}')">▶ Run</button>
        </div>
      </div>
    </div>
  `).join('');
}

function buildCategoryFilters() {
  const cats = ['All', ...new Set(state.prompts.map(p => p.category).filter(Boolean))];
  const bar = document.getElementById('category-filters');
  bar.innerHTML = cats.map(c => `
    <span class="chip ${c === state.activeCategory ? 'active' : ''}" data-cat="${c}" onclick="setCategoryFilter(this)">${c}</span>
  `).join('');
}

function setCategoryFilter(el) {
  state.activeCategory = el.dataset.cat;
  document.querySelectorAll('#category-filters .chip').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  renderPrompts();
}

function filterPrompts() {
  state.searchQuery = document.getElementById('library-search').value;
  renderPrompts();
}

// ─── Prompt CRUD ───
function openNewPromptModal() {
  state.editingPromptId = null;
  document.getElementById('modal-title').textContent = 'New Prompt';
  document.getElementById('modal-prompt-id').value = '';
  document.getElementById('modal-name').value = '';
  document.getElementById('modal-icon').value = '✨';
  document.getElementById('modal-category').value = '';
  document.getElementById('modal-desc').value = '';
  document.getElementById('modal-template').value = '';
  document.getElementById('prompt-modal').classList.add('open');
  setTimeout(() => document.getElementById('modal-name').focus(), 50);
}

function editPrompt(id) {
  const p = state.prompts.find(x => x.id === id);
  if (!p) return;
  state.editingPromptId = id;
  document.getElementById('modal-title').textContent = 'Edit Prompt';
  document.getElementById('modal-prompt-id').value = id;
  document.getElementById('modal-name').value = p.name;
  document.getElementById('modal-icon').value = p.icon || '✨';
  document.getElementById('modal-category').value = p.category || '';
  document.getElementById('modal-desc').value = p.description || '';
  document.getElementById('modal-template').value = p.template || '';
  document.getElementById('prompt-modal').classList.add('open');
}

function savePromptModal() {
  const name = document.getElementById('modal-name').value.trim();
  const template = document.getElementById('modal-template').value.trim();
  if (!name || !template) { toast('Name and template are required', 'error'); return; }

  const data = {
    name,
    icon: document.getElementById('modal-icon').value.trim() || '✨',
    category: document.getElementById('modal-category').value.trim() || 'Custom',
    description: document.getElementById('modal-desc').value.trim(),
    template
  };

  if (state.editingPromptId) {
    const idx = state.prompts.findIndex(p => p.id === state.editingPromptId);
    if (idx >= 0) state.prompts[idx] = { ...state.prompts[idx], ...data };
    toast('Prompt updated', 'success');
  } else {
    state.prompts.push({ ...data, id: 'custom-' + Date.now(), builtIn: false });
    toast('Prompt created', 'success');
  }

  savePrompts();
  closePromptModal();
  buildCategoryFilters();
  renderPrompts();
  refreshRunSelect();
}

function deletePrompt(id) {
  if (!confirm('Delete this prompt?')) return;
  state.prompts = state.prompts.filter(p => p.id !== id);
  savePrompts();
  buildCategoryFilters();
  renderPrompts();
  refreshRunSelect();
  toast('Prompt deleted', 'info');
}

function closePromptModal() {
  document.getElementById('prompt-modal').classList.remove('open');
}

function insertVariable(v) {
  const ta = document.getElementById('modal-template');
  const start = ta.selectionStart, end = ta.selectionEnd;
  ta.value = ta.value.slice(0, start) + v + ta.value.slice(end);
  ta.selectionStart = ta.selectionEnd = start + v.length;
  ta.focus();
}

// ─── Quick Run ───
function refreshRunSelect() {
  const sel = document.getElementById('run-prompt-select');
  const cur = sel.value;
  const groups = {};
  state.prompts.forEach(p => {
    const cat = p.category || 'Custom';
    if (!groups[cat]) groups[cat] = [];
    groups[cat].push(p);
  });
  sel.innerHTML = '<option value="">— Select a prompt —</option>';
  Object.entries(groups).forEach(([cat, prompts]) => {
    const og = document.createElement('optgroup');
    og.label = cat;
    prompts.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = `${p.icon || '📝'} ${p.name}`;
      og.appendChild(opt);
    });
    sel.appendChild(og);
  });
  if (cur) sel.value = cur;
}

function runFromLibrary(promptId) {
  switchTab('run');
  document.getElementById('run-prompt-select').value = promptId;
  const inputEl = document.getElementById('run-input');
  if (!inputEl.value.trim()) inputEl.focus();
  else executeRun();
}

async function executeRun() {
  if (state.isStreaming) return;

  const promptId = document.getElementById('run-prompt-select').value;
  const inputText = document.getElementById('run-input').value.trim();
  const prompt = state.prompts.find(p => p.id === promptId);

  if (!prompt) { toast('Please select a prompt', 'error'); return; }

  const { provider, systemPrompt, maxTokens } = state.settings;
  const apiKey = state.settings[`${provider}Key`];
  const model = state.settings[`${provider}Model`];

  if (!apiKey) {
    toast(`No ${providerName(provider)} API key. Go to Settings → configure your key.`, 'error');
    switchTab('settings');
    return;
  }

  // Build final prompt
  let finalPrompt = prompt.template;
  finalPrompt = finalPrompt.replace(/{{selected_text}}/g, inputText || '[no text provided]');
  finalPrompt = finalPrompt.replace(/{{clipboard}}/g, inputText || '[no text provided]');
  finalPrompt = finalPrompt.replace(/{{custom_input}}/g, inputText || '[no text provided]');

  // Prepare UI
  state.isStreaming = true;
  state.currentOutput = '';
  document.getElementById('run-btn').disabled = true;
  document.getElementById('run-btn').textContent = '⏸ Running…';
  document.getElementById('streaming-status').style.display = 'flex';
  document.getElementById('streaming-text').textContent = `Generating with ${providerName(provider)} ${model}…`;
  document.getElementById('copy-output-btn').style.display = 'none';

  const outputPanel = document.getElementById('run-output-panel');
  outputPanel.innerHTML = '<div class="output-content" id="output-text"></div>';
  const outputEl = document.getElementById('output-text');

  const histEntry = {
    id: Date.now(),
    promptId, promptName: prompt.name, promptIcon: prompt.icon,
    provider, model, input: inputText,
    output: '', timestamp: new Date().toISOString()
  };

  try {
    const stream = streamAI(finalPrompt, { provider, model, apiKey, systemPrompt, maxTokens: parseInt(maxTokens) });
    for await (const chunk of stream) {
      state.currentOutput += chunk;
      histEntry.output = state.currentOutput;
      outputEl.innerHTML = escHtml(state.currentOutput) + '<span class="output-cursor"></span>';
      outputPanel.scrollTop = outputPanel.scrollHeight;
    }
    // Remove cursor
    outputEl.innerHTML = escHtml(state.currentOutput);
    document.getElementById('copy-output-btn').style.display = 'flex';

    // Save to history
    histEntry.output = state.currentOutput;
    state.history.unshift(histEntry);
    saveHistory();
    updateHistoryBadge();
    toast('Done! ✓', 'success');
  } catch (err) {
    outputEl.innerHTML = `<span style="color:var(--danger)">⚠️ Error: ${escHtml(err.message)}</span>`;
    toast('API error — check settings', 'error');
  } finally {
    state.isStreaming = false;
    document.getElementById('run-btn').disabled = false;
    document.getElementById('run-btn').textContent = '▶ Run';
    document.getElementById('streaming-status').style.display = 'none';
  }
}

function copyOutput() {
  navigator.clipboard.writeText(state.currentOutput).then(() => toast('Copied!', 'success'));
}

function clearRun() {
  document.getElementById('run-input').value = '';
  document.getElementById('run-output-panel').innerHTML = '<div class="output-placeholder">AI response will appear here…</div>';
  document.getElementById('copy-output-btn').style.display = 'none';
  state.currentOutput = '';
}

async function pasteFromClipboard() {
  try {
    const text = await navigator.clipboard.readText();
    document.getElementById('run-input').value = text;
    toast('Pasted from clipboard', 'info');
  } catch {
    toast('Paste failed — press Ctrl+V manually', 'error');
  }
}

// ─── AI Streaming ───
async function* streamAI(prompt, { provider, model, apiKey, systemPrompt, maxTokens }) {
  if (provider === 'gemini') yield* streamGemini(prompt, { model, apiKey, systemPrompt, maxTokens });
  else if (provider === 'openai') yield* streamOpenAI(prompt, { model, apiKey, systemPrompt, maxTokens });
  else if (provider === 'anthropic') yield* streamAnthropic(prompt, { model, apiKey, systemPrompt, maxTokens });
  else throw new Error('Unknown provider: ' + provider);
}

async function* streamGemini(prompt, { model, apiKey, systemPrompt, maxTokens }) {
  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { maxOutputTokens: maxTokens }
  };
  if (systemPrompt) body.systemInstruction = { parts: [{ text: systemPrompt }] };

  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?key=${apiKey}&alt=sse`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
  );

  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ error: { message: resp.statusText } }));
    throw new Error(err.error?.message || `Gemini error ${resp.status}`);
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = line.slice(6).trim();
        if (!data || data === '[DONE]') continue;
        try {
          const j = JSON.parse(data);
          const text = j.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) yield text;
        } catch {}
      }
    }
  }
}

async function* streamOpenAI(prompt, { model, apiKey, systemPrompt, maxTokens }) {
  const messages = [];
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
  messages.push({ role: 'user', content: prompt });

  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, stream: true, max_tokens: maxTokens })
  });

  if (!resp.ok) {
    const err = await resp.json().catch(() => ({}));
    throw new Error(err.error?.message || `OpenAI error ${resp.status}`);
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = line.slice(6).trim();
        if (data === '[DONE]') return;
        try {
          const j = JSON.parse(data);
          const text = j.choices?.[0]?.delta?.content;
          if (text) yield text;
        } catch {}
      }
    }
  }
}

async function* streamAnthropic(prompt, { model, apiKey, systemPrompt, maxTokens }) {
  // Anthropic requires a server-side proxy due to CORS
  const proxyUrl = 'http://localhost:3000/api/anthropic';

  let resp;
  try {
    resp = await fetch(proxyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey, model, prompt, systemPrompt, maxTokens })
    });
  } catch {
    throw new Error('Anthropic requires the local server (Node.js) to be running. Start it with start.bat or run: node server.js');
  }

  if (!resp.ok) {
    const err = await resp.json().catch(() => ({}));
    throw new Error(err.error?.message || `Anthropic proxy error ${resp.status}`);
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = line.slice(6).trim();
        try {
          const j = JSON.parse(data);
          if (j.type === 'content_block_delta' && j.delta?.text) yield j.delta.text;
        } catch {}
      }
    }
  }
}

// ─── History ───
function renderHistory() {
  const list = document.getElementById('history-list');
  if (state.history.length === 0) {
    list.innerHTML = `<div class="empty-state"><div class="empty-icon">🕐</div><div class="empty-title">No history yet</div><div class="empty-desc">Run a prompt and your results will appear here.</div></div>`;
    return;
  }
  list.innerHTML = state.history.map(h => `
    <div class="history-item" onclick="openHistoryModal(${h.id})">
      <div class="history-meta">
        <span class="history-name">${escHtml(h.promptIcon || '📝')} ${escHtml(h.promptName)}</span>
        <span class="history-badge">${providerName(h.provider)} · ${h.model.split('-').slice(-1)}</span>
        <span class="history-time">${formatTime(h.timestamp)}</span>
      </div>
      <div class="history-snippet">${escHtml(h.output.slice(0, 200))}</div>
    </div>
  `).join('');
}

function openHistoryModal(id) {
  const h = state.history.find(x => x.id === id);
  if (!h) return;
  state.currentHistoryEntry = h;
  document.getElementById('hmodal-title').textContent = `${h.promptIcon || '📝'} ${h.promptName}`;
  document.getElementById('hmodal-meta').textContent = `${providerName(h.provider)} · ${h.model} · ${formatTime(h.timestamp)}`;
  document.getElementById('hmodal-input').textContent = h.input || '(no input)';
  document.getElementById('hmodal-output').textContent = h.output;
  document.getElementById('history-modal').classList.add('open');
}

function closeHistoryModal() {
  document.getElementById('history-modal').classList.remove('open');
}

function reuseHistoryEntry() {
  const h = state.currentHistoryEntry;
  if (!h) return;
  closeHistoryModal();
  switchTab('run');
  document.getElementById('run-input').value = h.input;
  document.getElementById('run-prompt-select').value = h.promptId;
}

function copyHistoryOutput() {
  if (!state.currentHistoryEntry) return;
  navigator.clipboard.writeText(state.currentHistoryEntry.output).then(() => toast('Copied!', 'success'));
}

function clearHistory() {
  if (!confirm('Clear all history?')) return;
  state.history = [];
  saveHistory();
  updateHistoryBadge();
  renderHistory();
  toast('History cleared', 'info');
}

function updateHistoryBadge() {
  const badge = document.getElementById('history-count');
  if (state.history.length > 0) {
    badge.textContent = state.history.length;
    badge.style.display = 'block';
  } else {
    badge.style.display = 'none';
  }
}

// ─── Settings ───
function migrateGeminiModel() {
  migrateGeminiSettings(state.settings);
}

function loadSettingsUI() {
  migrateGeminiModel();
  const s = state.settings;
  document.getElementById('gemini-key').value = s.geminiKey || '';
  document.getElementById('gemini-model').value = s.geminiModel || 'gemini-3.5-flash';
  document.getElementById('openai-key').value = s.openaiKey || '';
  document.getElementById('openai-model').value = s.openaiModel || 'gpt-4o-mini';
  document.getElementById('anthropic-key').value = s.anthropicKey || '';
  document.getElementById('anthropic-model').value = s.anthropicModel || 'claude-3-5-sonnet-20241022';
  document.getElementById('system-prompt').value = s.systemPrompt || '';
  document.getElementById('max-tokens').value = s.maxTokens || 2048;
  selectProvider(s.provider || 'gemini', false);
}

function selectProvider(provider, save = true) {
  state.settings.provider = provider;
  document.querySelectorAll('.provider-card').forEach(c => c.classList.remove('selected'));
  document.getElementById('pcard-' + provider).classList.add('selected');
  ['gemini', 'openai', 'anthropic'].forEach(p => {
    document.getElementById('section-' + p).style.display = p === provider ? 'block' : 'none';
  });
  updateStatusBadge();
  if (save) saveSettingsToStorage();
}

function readSettingsFromUI() {
  state.settings.geminiKey = document.getElementById('gemini-key').value.trim();
  state.settings.geminiModel = document.getElementById('gemini-model').value;
  state.settings.openaiKey = document.getElementById('openai-key').value.trim();
  state.settings.openaiModel = document.getElementById('openai-model').value;
  state.settings.anthropicKey = document.getElementById('anthropic-key').value.trim();
  state.settings.anthropicModel = document.getElementById('anthropic-model').value;
  state.settings.systemPrompt = document.getElementById('system-prompt').value.trim();
  state.settings.maxTokens = parseInt(document.getElementById('max-tokens').value);
}

function saveSettings() {
  readSettingsFromUI();
  saveSettingsToStorage();
  updateStatusBadge();
  toast('Settings saved!', 'success');
}

async function testConnection() {
  readSettingsFromUI();
  saveSettingsToStorage();
  updateStatusBadge();
  const { provider } = state.settings;
  const apiKey = state.settings[`${provider}Key`];
  if (!apiKey) { toast('Enter an API key first', 'error'); return; }

  toast(`Testing ${providerName(provider)} connection…`, 'info');
  try {
    const result = [];
    for await (const chunk of streamAI('Say "OK" and nothing else.', {
      provider, model: state.settings[`${provider}Model`],
      apiKey, systemPrompt: '', maxTokens: 10
    })) { result.push(chunk); }
    toast(`✅ ${providerName(provider)} connected! Response: "${result.join('').trim()}"`, 'success');
  } catch (err) {
    toast(`❌ Error: ${err.message}`, 'error');
  }
}

function updateStatusBadge() {
  const { provider } = state.settings;
  const key = state.settings[`${provider}Key`];
  const dot = document.getElementById('status-dot');
  const name = document.getElementById('status-provider');
  name.textContent = `${providerName(provider)} — ${state.settings[provider + 'Model']?.split('-').slice(0, 3).join('-') || ''}`;
  dot.className = 'provider-dot' + (key ? '' : ' off');
}

function toggleKeyVisibility(inputId) {
  const inp = document.getElementById(inputId);
  inp.type = inp.type === 'password' ? 'text' : 'password';
}

// ─── Utilities ───
function providerName(p) {
  return { gemini: 'Gemini', openai: 'OpenAI', anthropic: 'Anthropic' }[p] || p;
}

function formatTime(iso) {
  const d = new Date(iso);
  const now = new Date();
  const diff = (now - d) / 1000;
  if (diff < 60) return 'Just now';
  if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
  if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
  return d.toLocaleDateString();
}

function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function toast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  el.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ️'}</span><span class="toast-body">${escHtml(msg)}</span>`;
  container.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.3s'; setTimeout(() => el.remove(), 300); }, 3500);
}

// ─── Handle URL params (from overlay / AHK) ───
function handleURLParams() {
  const params = new URLSearchParams(window.location.search);
  const text = params.get('text');
  const promptId = params.get('prompt');
  if (text || promptId) {
    switchTab('run');
    if (text) document.getElementById('run-input').value = decodeURIComponent(text);
    if (promptId) document.getElementById('run-prompt-select').value = promptId;
    if (text && promptId) setTimeout(() => executeRun(), 100);
  }
}

// ─── Init ───
function init() {
  loadState();
  buildCategoryFilters();
  renderPrompts();
  refreshRunSelect();
  loadSettingsUI();
  updateHistoryBadge();
  handleURLParams();

  // Close modals on overlay click
  document.getElementById('prompt-modal').addEventListener('click', e => { if (e.target === e.currentTarget) closePromptModal(); });
  document.getElementById('history-modal').addEventListener('click', e => { if (e.target === e.currentTarget) closeHistoryModal(); });

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closePromptModal(); closeHistoryModal(); }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      const tab = document.querySelector('.tab-pane.active')?.id;
      if (tab === 'tab-run') executeRun();
    }
  });
}

document.addEventListener('DOMContentLoaded', init);
