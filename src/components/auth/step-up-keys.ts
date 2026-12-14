import type { MessageKey } from '@/lib/i18n';

// The step-up dialog's words (F1-1b), outside StepUp.tsx so a server page can pick them for a page outside the shell
// (the staff MCP's consent page, docs/45): a client file hands the server nothing but its components.
export const STEP_UP_KEYS = [
  'stepup.title',
  'stepup.lead.authenticator',
  'stepup.lead.email',
  'stepup.password',
  'stepup.showPassword',
  'stepup.code.authenticator',
  'stepup.code.email',
  'stepup.send',
  'stepup.sent',
  'stepup.confirm',
  'stepup.cancel',
  'stepup.wrong',
  'stepup.network',
] as const satisfies readonly MessageKey[];
