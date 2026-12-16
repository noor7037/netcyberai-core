import type { MessageKey } from '@/lib/i18n';

// The words of the parent's assistant card and the connect page (docs/51 §8).
export const FAMILY_ASSISTANT_KEYS: MessageKey[] = [
  'fam.mcp.title', 'fam.mcp.lead', 'fam.mcp.address', 'fam.mcp.copy', 'fam.mcp.copied', 'fam.mcp.how', 'fam.mcp.step1', 'fam.mcp.step2', 'fam.mcp.step3',
  'fam.mcp.soon', 'fam.mcp.can', 'fam.mcp.cannot', 'fam.mcp.try', 'fam.mcp.try.1', 'fam.mcp.try.2', 'fam.mcp.try.3', 'fam.mcp.keeps',
  'fam.mcp.connected', 'fam.mcp.none', 'fam.mcp.forChild', 'fam.mcp.lastUsed', 'fam.mcp.never', 'fam.mcp.calls', 'fam.mcp.until', 'fam.mcp.disconnect',
  'fam.mcp.disconnected', 'fam.mcp.off', 'fam.err.network', 'fam.err.not_found', 'fam.err.parent_pin_required',
];
export const FAMILY_STUDENT_ASSISTANT_KEYS: MessageKey[] = [...FAMILY_ASSISTANT_KEYS, 'fam.mcp.student.title', 'fam.mcp.student.lead', 'fam.mcp.student.parent', 'fam.mcp.student.open', 'fam.profile.title'];
export const FAMILY_CONNECT_KEYS: MessageKey[] = [
  'fam.mcp.connect.title', 'fam.mcp.connect.lead', 'fam.mcp.connect.child', 'fam.mcp.connect.pin', 'fam.mcp.connect.allow', 'fam.mcp.connect.deny',
  'fam.mcp.connect.notChecked', 'fam.mcp.can', 'fam.mcp.cannot', 'fam.mcp.keeps', 'fam.mcp.connect.noChildren', 'fam.mcp.connect.childPhone', 'fam.mcp.off',
  'fam.mcp.connect.bad', 'fam.mcp.connect.days', 'fam.mcp.connect.parentHere', 'fam.child.required', 'fam.err.wrong', 'fam.err.wait', 'fam.err.no_pin', 'fam.err.network', 'fam.err.child',
  'fam.err.switched_off', 'fam.err.not_signed_in',
];
