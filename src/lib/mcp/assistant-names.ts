// The assistants a person may connect, named only here (C375 keeps the product's own words free of them; C619): the
// connect guide and buttons name the assistant the person picks, as its maker spells it, and open its connector page.
export const ASSISTANT_NAMES = { claude: 'Claude', openai: 'ChatGPT' } as const;
export const ASSISTANTS = [
  { id: 'claude', name: ASSISTANT_NAMES.claude, href: 'https://claude.ai/settings/connectors' },
  { id: 'openai', name: ASSISTANT_NAMES.openai, href: 'https://chatgpt.com/#settings/Connectors' },
] as const;
