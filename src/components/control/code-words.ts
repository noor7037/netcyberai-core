// A system code read as words, for a table that would otherwise show `billing.plan_changed` or
// `attendance_absence_notification`. Only a reading aid: the exact code stays on screen or in a tooltip.
export function codeWords(code: string): string {
  const words = code.replace(/([a-z])([A-Z])/g, (_, lower: string, upper: string) => `${lower} ${upper}`).replace(/[._-]+/g, ' ').trim().toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

// A long id shortened for a table cell (the full id stays in the tooltip and the detail view).
export function shortId(id: string): string {
  return /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id) ? `${id.slice(0, 8)}…` : id;
}

// Outside services by their own product names; an id not listed shows as itself.
const SERVICE_NAMES: Record<string, string> = {
  anthropic: 'Anthropic',
  elevenlabs: 'ElevenLabs',
  gemini: 'Google Gemini',
  google_stt: 'Google Speech-to-Text',
  google_tts: 'Google Text-to-Speech',
  meta: 'Meta (WhatsApp)',
  nvidia: 'NVIDIA',
  openai: 'OpenAI',
  openai_compatible: 'OpenAI-compatible',
  openrouter: 'OpenRouter',
  razorpay: 'Razorpay',
  resend: 'Resend',
  sarvam: 'Sarvam AI',
  vertex_ai: 'Google Vertex AI',
  'workers-ai': 'Cloudflare Workers AI',
  youtube: 'YouTube',
};

export function serviceName(id: string): string {
  return SERVICE_NAMES[id] ?? id;
}
