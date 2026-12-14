import type { AiRequest, ChatMessage } from '@/lib/ai/platform';
import { scrub, type NameBook } from './redact';

// The one way a conversation leaves for the school agent's model (school_agent.plan). The instructions and every message are
// scrubbed here, whatever built them: history, the person's words, route answers, errors. Photos cannot be scrubbed and pass as they are.
export function sealRequest(system: string, messages: readonly ChatMessage[], book: NameBook): AiRequest {
  return { system: scrub(system, book), messages: messages.map((m) => ({ ...m, content: scrub(m.content, book) })), maxTokens: 4000, responseFormat: 'json' };
}
