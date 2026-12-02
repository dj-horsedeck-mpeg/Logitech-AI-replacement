// ══════════════════════════════════════════════════
//  Logi AI Replacement — Shared Defaults & Migration
// ══════════════════════════════════════════════════

const DEFAULT_PROMPTS = [
  {
    id: 'built-in-reply',
    name: 'Reply to Message',
    icon: '↩️',
    category: 'Communication',
    description: 'Generate a professional reply to selected text or a message.',
    template: 'Write a professional and friendly reply to the following message. Keep it concise and natural:\n\n{{selected_text}}',
    builtIn: true
  },
  {
    id: 'built-in-summarize',
    name: 'Summarize Text',
    icon: '📝',
    category: 'Productivity',
    description: 'Summarize selected text into key points.',
    template: 'Please provide a concise summary of the following text. Use bullet points for key takeaways:\n\n{{selected_text}}',
    builtIn: true
  },
  {
    id: 'built-in-improve',
    name: 'Improve Writing',
    icon: '✨',
    category: 'Writing',
    description: 'Fix grammar, improve clarity and style.',
    template: 'Improve the following text for grammar, clarity, and style. Preserve the original meaning and tone:\n\n{{selected_text}}',
    builtIn: true
  },
  {
    id: 'built-in-translate',
    name: 'Translate to English',
    icon: '🌐',
    category: 'Language',
    description: 'Translate selected text to English.',
    template: 'Translate the following text to English. If it is already in English, return it unchanged:\n\n{{selected_text}}',
    builtIn: true
  },
  {
    id: 'built-in-explain',
    name: 'Explain This',
    icon: '💡',
    category: 'Learning',
    description: 'Explain a concept or passage in simple terms.',
    template: 'Explain the following in simple, easy-to-understand terms. Use analogies where helpful:\n\n{{selected_text}}',
    builtIn: true
  },
  {
    id: 'built-in-brainstorm',
    name: 'Brainstorm Ideas',
    icon: '🧠',
    category: 'Creativity',
    description: 'Generate creative ideas based on your input.',
    template: 'Generate 10 creative and diverse ideas related to the following topic:\n\n{{selected_text}}',
    builtIn: true
  },
  {
    id: 'built-in-code-explain',
    name: 'Explain Code',
    icon: '💻',
    category: 'Development',
    description: 'Explain what a piece of code does.',
    template: 'Explain what the following code does in plain English. Note any important details, potential issues, or improvements:\n\n```\n{{selected_text}}\n```',
    builtIn: true
  },
  {
    id: 'built-in-email',
    name: 'Write Email',
    icon: '📧',
    category: 'Communication',
    description: 'Turn bullet points into a polished email.',
    template: 'Write a professional email based on the following notes or points. Include a subject line:\n\n{{selected_text}}',
    builtIn: true
  }
];

// Auto-migrate retired or mislabeled model names to active equivalents
const MODEL_MIGRATIONS = {
  geminiModel: {
    'gemini-2.0-flash': 'gemini-4-hydrogen',
    'gemini-2.0-flash-lite': 'gemini-3.5-flash-lite',
    'gemini-2.0-flash-thinking-exp': 'gemini-4-hydrogen',
    'gemini-1.5-flash': 'gemini-3.5-flash',
    'gemini-1.5-pro': 'gemini-4-hydrogen',
    'gemini-1.5-flash-latest': 'gemini-3.5-flash',
    'gemini-1.5-pro-latest': 'gemini-4-hydrogen',
    'gemini-3.1-pro': 'gemini-4-hydrogen',
  },
  anthropicModel: {
    'claude-3-5-sonnet-20241022': 'claude-sonnet-5-5',
    'claude-3-5-haiku-20241022': 'claude-haiku-5-5',
    'claude-3-opus-20240229': 'claude-opus-5-5',
  },
  openaiModel: {
    'gpt-4o': 'gpt-6.2-sol',
    'gpt-4-turbo': 'gpt-6.2-sol',
    'gpt-3.5-turbo': 'gpt-6-luna',
  }
};

function migrateGeminiSettings(settings) {
  if (!settings) return settings;
  let changed = false;
  for (const [field, map] of Object.entries(MODEL_MIGRATIONS)) {
    const current = settings[field];
    if (current && map[current]) {
      console.log(`[Migration] ${field} updated: ${current} → ${map[current]}`);
      settings[field] = map[current];
      changed = true;
    }
  }
  if (changed) {
    localStorage.setItem('logi_settings', JSON.stringify(settings));
  }
  return settings;
}

function buildOpenAIRequestBody(model, messages, maxTokens) {
  return JSON.stringify({
    model,
    messages,
    stream: true,
    max_completion_tokens: maxTokens
  });
}
