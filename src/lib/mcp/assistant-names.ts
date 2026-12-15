// The assistants a person may connect, named only here (C375 keeps the product's own words free of them; C619, C620):
// the connect panel names each as its maker spells it, with its maker, its mark and its connector page.
export const ASSISTANT_NAMES = { claude: 'Claude', openai: 'ChatGPT' } as const;
export type AssistantId = 'claude' | 'openai' | 'gemini' | 'mistral';
export type Assistant = {
  id: AssistantId;
  name: string;
  maker: string;
  // open: our sign-in accepts its return address (REDIRECT_ALLOWLIST). soon: its app cannot take a school connector yet.
  status: 'open' | 'soon';
  href?: string; // its connector settings
  ask?: string; // a new chat with a question typed (only the question's words travel, C620)
};
export const ASSISTANTS: readonly Assistant[] = [
  { id: 'claude', name: ASSISTANT_NAMES.claude, maker: 'Anthropic', status: 'open', href: 'https://claude.ai/settings/connectors', ask: 'https://claude.ai/new?q=' },
  { id: 'openai', name: ASSISTANT_NAMES.openai, maker: 'OpenAI', status: 'open', href: 'https://chatgpt.com/#settings/Connectors', ask: 'https://chatgpt.com/?q=' },
  { id: 'gemini', name: 'Gemini', maker: 'Google', status: 'soon' },
  { id: 'mistral', name: 'Le Chat', maker: 'Mistral AI', status: 'soon' },
];
