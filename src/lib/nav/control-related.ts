// Where each Control area leads next (C577): 3 to 5 real decision paths, each a deep link to the tab that answers the next question.
// Every `?tab=` is one the target page really reads; test/control/control-related.test.ts checks that against the page files.
// The strings live in messages as control.rel.<area>.<id>.l (label) and .w (why).
// In a link on the school page, {id} is replaced by that school's id.

export type RelatedLink = { id: string; href: string; labelKey: string; whyKey: string };

export const CONTROL_RELATED: Record<string, readonly RelatedLink[]> = {
  'schools': [
    { id: 'billing', href: '/control/billing-plans?tab=schools', labelKey: 'control.rel.schools.billing.l', whyKey: 'control.rel.schools.billing.w' },
    { id: 'onboard', href: '/control/onboarding?tab=pipeline', labelKey: 'control.rel.schools.onboard.l', whyKey: 'control.rel.schools.onboard.w' },
    { id: 'mon', href: '/control/monitoring?tab=schools', labelKey: 'control.rel.schools.mon.l', whyKey: 'control.rel.schools.mon.w' },
    { id: 'tix', href: '/control/tickets', labelKey: 'control.rel.schools.tix.l', whyKey: 'control.rel.schools.tix.w' },
  ],
  'billing-plans': [
    { id: 'schools', href: '/control/schools', labelKey: 'control.rel.billing-plans.schools.l', whyKey: 'control.rel.billing-plans.schools.w' },
    { id: 'cost', href: '/control/messaging-cost?tab=spend', labelKey: 'control.rel.billing-plans.cost.l', whyKey: 'control.rel.billing-plans.cost.w' },
    { id: 'tpl', href: '/control/templates?tab=whatsapp', labelKey: 'control.rel.billing-plans.tpl.l', whyKey: 'control.rel.billing-plans.tpl.w' },
    { id: 'onboard', href: '/control/onboarding?tab=pipeline', labelKey: 'control.rel.billing-plans.onboard.l', whyKey: 'control.rel.billing-plans.onboard.w' },
  ],
  'ai': [
    { id: 'mon', href: '/control/monitoring?tab=health', labelKey: 'control.rel.ai.mon.l', whyKey: 'control.rel.ai.mon.w' },
    { id: 'ana', href: '/control/analytics?tab=ai', labelKey: 'control.rel.ai.ana.l', whyKey: 'control.rel.ai.ana.w' },
    { id: 'cost', href: '/control/messaging-cost?tab=limits', labelKey: 'control.rel.ai.cost.l', whyKey: 'control.rel.ai.cost.w' },
    { id: 'chg', href: '/control/system-settings?tab=changed', labelKey: 'control.rel.ai.chg.l', whyKey: 'control.rel.ai.chg.w' },
  ],
  'monitoring': [
    { id: 'ai', href: '/control/ai?tab=usage', labelKey: 'control.rel.monitoring.ai.l', whyKey: 'control.rel.monitoring.ai.w' },
    { id: 'wa', href: '/control/whatsapp?tab=account', labelKey: 'control.rel.monitoring.wa.l', whyKey: 'control.rel.monitoring.wa.w' },
    { id: 'int', href: '/control/integrations?tab=attention', labelKey: 'control.rel.monitoring.int.l', whyKey: 'control.rel.monitoring.int.w' },
    { id: 'tix', href: '/control/tickets', labelKey: 'control.rel.monitoring.tix.l', whyKey: 'control.rel.monitoring.tix.w' },
    { id: 'aud', href: '/control/audit-logs', labelKey: 'control.rel.monitoring.aud.l', whyKey: 'control.rel.monitoring.aud.w' },
  ],
  'messaging-cost': [
    { id: 'bill', href: '/control/billing-plans?tab=schools', labelKey: 'control.rel.messaging-cost.bill.l', whyKey: 'control.rel.messaging-cost.bill.w' },
    { id: 'tpl', href: '/control/templates?tab=whatsapp', labelKey: 'control.rel.messaging-cost.tpl.l', whyKey: 'control.rel.messaging-cost.tpl.w' },
    { id: 'wa', href: '/control/whatsapp?tab=schools', labelKey: 'control.rel.messaging-cost.wa.l', whyKey: 'control.rel.messaging-cost.wa.w' },
    { id: 'ana', href: '/control/analytics?tab=whatsapp', labelKey: 'control.rel.messaging-cost.ana.l', whyKey: 'control.rel.messaging-cost.ana.w' },
  ],
  'whatsapp': [
    { id: 'tpl', href: '/control/templates?tab=whatsapp', labelKey: 'control.rel.whatsapp.tpl.l', whyKey: 'control.rel.whatsapp.tpl.w' },
    { id: 'cost', href: '/control/messaging-cost?tab=spend', labelKey: 'control.rel.whatsapp.cost.l', whyKey: 'control.rel.whatsapp.cost.w' },
    { id: 'mon', href: '/control/monitoring?tab=messages', labelKey: 'control.rel.whatsapp.mon.l', whyKey: 'control.rel.whatsapp.mon.w' },
    { id: 'ana', href: '/control/analytics?tab=whatsapp', labelKey: 'control.rel.whatsapp.ana.l', whyKey: 'control.rel.whatsapp.ana.w' },
    { id: 'cons', href: '/control/compliance?tab=consent', labelKey: 'control.rel.whatsapp.cons.l', whyKey: 'control.rel.whatsapp.cons.w' },
  ],
  'templates': [
    { id: 'wa', href: '/control/whatsapp?tab=account', labelKey: 'control.rel.templates.wa.l', whyKey: 'control.rel.templates.wa.w' },
    { id: 'cost', href: '/control/messaging-cost?tab=rates', labelKey: 'control.rel.templates.cost.l', whyKey: 'control.rel.templates.cost.w' },
    { id: 'mon', href: '/control/monitoring?tab=messages', labelKey: 'control.rel.templates.mon.l', whyKey: 'control.rel.templates.mon.w' },
    { id: 'ana', href: '/control/analytics?tab=whatsapp', labelKey: 'control.rel.templates.ana.l', whyKey: 'control.rel.templates.ana.w' },
  ],
  'tickets': [
    { id: 'sup', href: '/control/support', labelKey: 'control.rel.tickets.sup.l', whyKey: 'control.rel.tickets.sup.w' },
    { id: 'sch', href: '/control/schools', labelKey: 'control.rel.tickets.sch.l', whyKey: 'control.rel.tickets.sch.w' },
    { id: 'aud', href: '/control/audit-logs', labelKey: 'control.rel.tickets.aud.l', whyKey: 'control.rel.tickets.aud.w' },
    { id: 'mon', href: '/control/monitoring?tab=health', labelKey: 'control.rel.tickets.mon.l', whyKey: 'control.rel.tickets.mon.w' },
  ],
  'support': [
    { id: 'tix', href: '/control/tickets', labelKey: 'control.rel.support.tix.l', whyKey: 'control.rel.support.tix.w' },
    { id: 'sch', href: '/control/schools', labelKey: 'control.rel.support.sch.l', whyKey: 'control.rel.support.sch.w' },
    { id: 'usr', href: '/control/users?tab=accounts', labelKey: 'control.rel.support.usr.l', whyKey: 'control.rel.support.usr.w' },
    { id: 'aud', href: '/control/audit-logs', labelKey: 'control.rel.support.aud.l', whyKey: 'control.rel.support.aud.w' },
  ],
  'leads': [
    { id: 'pipe', href: '/control?tab=pipeline', labelKey: 'control.rel.leads.pipe.l', whyKey: 'control.rel.leads.pipe.w' },
    { id: 'onb', href: '/control/onboarding?tab=pipeline', labelKey: 'control.rel.leads.onb.l', whyKey: 'control.rel.leads.onb.w' },
    { id: 'new', href: '/control/onboarding?tab=new', labelKey: 'control.rel.leads.new.l', whyKey: 'control.rel.leads.new.w' },
    { id: 'trial', href: '/control/billing-plans?tab=trials', labelKey: 'control.rel.leads.trial.l', whyKey: 'control.rel.leads.trial.w' },
  ],
  'onboarding': [
    { id: 'leads', href: '/control/leads', labelKey: 'control.rel.onboarding.leads.l', whyKey: 'control.rel.onboarding.leads.w' },
    { id: 'pipe', href: '/control?tab=pipeline', labelKey: 'control.rel.onboarding.pipe.l', whyKey: 'control.rel.onboarding.pipe.w' },
    { id: 'trial', href: '/control/billing-plans?tab=trials', labelKey: 'control.rel.onboarding.trial.l', whyKey: 'control.rel.onboarding.trial.w' },
    { id: 'sch', href: '/control/schools?show=onboarding', labelKey: 'control.rel.onboarding.sch.l', whyKey: 'control.rel.onboarding.sch.w' },
  ],
  'users': [
    { id: 'aud', href: '/control/audit-logs', labelKey: 'control.rel.users.aud.l', whyKey: 'control.rel.users.aud.w' },
    { id: 'sch', href: '/control/schools', labelKey: 'control.rel.users.sch.l', whyKey: 'control.rel.users.sch.w' },
    { id: 'acc', href: '/control/account?tab=signin', labelKey: 'control.rel.users.acc.l', whyKey: 'control.rel.users.acc.w' },
    { id: 'comp', href: '/control/compliance?tab=requests', labelKey: 'control.rel.users.comp.l', whyKey: 'control.rel.users.comp.w' },
  ],
  'audit-logs': [
    { id: 'usr', href: '/control/users?tab=accounts', labelKey: 'control.rel.audit-logs.usr.l', whyKey: 'control.rel.audit-logs.usr.w' },
    { id: 'chg', href: '/control/system-settings?tab=changed', labelKey: 'control.rel.audit-logs.chg.l', whyKey: 'control.rel.audit-logs.chg.w' },
    { id: 'comp', href: '/control/compliance?tab=requests', labelKey: 'control.rel.audit-logs.comp.l', whyKey: 'control.rel.audit-logs.comp.w' },
    { id: 'tix', href: '/control/tickets', labelKey: 'control.rel.audit-logs.tix.l', whyKey: 'control.rel.audit-logs.tix.w' },
  ],
  'compliance': [
    { id: 'aud', href: '/control/audit-logs', labelKey: 'control.rel.compliance.aud.l', whyKey: 'control.rel.compliance.aud.w' },
    { id: 'usr', href: '/control/users?tab=accounts', labelKey: 'control.rel.compliance.usr.l', whyKey: 'control.rel.compliance.usr.w' },
    { id: 'wa', href: '/control/whatsapp?tab=account', labelKey: 'control.rel.compliance.wa.l', whyKey: 'control.rel.compliance.wa.w' },
    { id: 'sys', href: '/control/system-settings?tab=here', labelKey: 'control.rel.compliance.sys.l', whyKey: 'control.rel.compliance.sys.w' },
  ],
  'analytics': [
    { id: 'ai', href: '/control/ai?tab=usage', labelKey: 'control.rel.analytics.ai.l', whyKey: 'control.rel.analytics.ai.w' },
    { id: 'mon', href: '/control/monitoring?tab=health', labelKey: 'control.rel.analytics.mon.l', whyKey: 'control.rel.analytics.mon.w' },
    { id: 'fam', href: '/control/family?tab=overview', labelKey: 'control.rel.analytics.fam.l', whyKey: 'control.rel.analytics.fam.w' },
    { id: 'learn', href: '/control?tab=learning', labelKey: 'control.rel.analytics.learn.l', whyKey: 'control.rel.analytics.learn.w' },
  ],
  'apps': [
    { id: 'mon', href: '/control/monitoring?tab=health', labelKey: 'control.rel.apps.mon.l', whyKey: 'control.rel.apps.mon.w' },
    { id: 'fam', href: '/control/family?tab=overview', labelKey: 'control.rel.apps.fam.l', whyKey: 'control.rel.apps.fam.w' },
    { id: 'int', href: '/control/integrations?tab=attention', labelKey: 'control.rel.apps.int.l', whyKey: 'control.rel.apps.int.w' },
    { id: 'chg', href: '/control/system-settings?tab=changed', labelKey: 'control.rel.apps.chg.l', whyKey: 'control.rel.apps.chg.w' },
  ],
  'family': [
    { id: 'apps', href: '/control/apps?tab=family', labelKey: 'control.rel.family.apps.l', whyKey: 'control.rel.family.apps.w' },
    { id: 'cont', href: '/control/content?tab=syllabus', labelKey: 'control.rel.family.cont.l', whyKey: 'control.rel.family.cont.w' },
    { id: 'ai', href: '/control/ai?tab=features', labelKey: 'control.rel.family.ai.l', whyKey: 'control.rel.family.ai.w' },
    { id: 'boards', href: '/control/boards?tab=family', labelKey: 'control.rel.family.boards.l', whyKey: 'control.rel.family.boards.w' },
  ],
  'content': [
    { id: 'boards', href: '/control/boards?tab=school', labelKey: 'control.rel.content.boards.l', whyKey: 'control.rel.content.boards.w' },
    { id: 'fam', href: '/control/family?tab=subjects', labelKey: 'control.rel.content.fam.l', whyKey: 'control.rel.content.fam.w' },
    { id: 'ai', href: '/control/ai?tab=features', labelKey: 'control.rel.content.ai.l', whyKey: 'control.rel.content.ai.w' },
    { id: 'ana', href: '/control/analytics?tab=people', labelKey: 'control.rel.content.ana.l', whyKey: 'control.rel.content.ana.w' },
  ],
  'boards': [
    { id: 'cont', href: '/control/content?tab=syllabus', labelKey: 'control.rel.boards.cont.l', whyKey: 'control.rel.boards.cont.w' },
    { id: 'fam', href: '/control/family?tab=overview', labelKey: 'control.rel.boards.fam.l', whyKey: 'control.rel.boards.fam.w' },
    { id: 'sch', href: '/control/schools', labelKey: 'control.rel.boards.sch.l', whyKey: 'control.rel.boards.sch.w' },
    { id: 'apps', href: '/control/apps?tab=preview', labelKey: 'control.rel.boards.apps.l', whyKey: 'control.rel.boards.apps.w' },
  ],
  'integrations': [
    { id: 'mon', href: '/control/monitoring?tab=health', labelKey: 'control.rel.integrations.mon.l', whyKey: 'control.rel.integrations.mon.w' },
    { id: 'sys', href: '/control/system-settings?tab=elsewhere', labelKey: 'control.rel.integrations.sys.l', whyKey: 'control.rel.integrations.sys.w' },
    { id: 'wa', href: '/control/whatsapp?tab=credentials', labelKey: 'control.rel.integrations.wa.l', whyKey: 'control.rel.integrations.wa.w' },
    { id: 'ai', href: '/control/ai?tab=services', labelKey: 'control.rel.integrations.ai.l', whyKey: 'control.rel.integrations.ai.w' },
  ],
  'system-settings': [
    { id: 'int', href: '/control/integrations?tab=attention', labelKey: 'control.rel.system-settings.int.l', whyKey: 'control.rel.system-settings.int.w' },
    { id: 'aud', href: '/control/audit-logs', labelKey: 'control.rel.system-settings.aud.l', whyKey: 'control.rel.system-settings.aud.w' },
    { id: 'mon', href: '/control/monitoring?tab=health', labelKey: 'control.rel.system-settings.mon.l', whyKey: 'control.rel.system-settings.mon.w' },
    { id: 'acc', href: '/control/account?tab=signin', labelKey: 'control.rel.system-settings.acc.l', whyKey: 'control.rel.system-settings.acc.w' },
  ],
  'account': [
    { id: 'usr', href: '/control/users?tab=accounts', labelKey: 'control.rel.account.usr.l', whyKey: 'control.rel.account.usr.w' },
    { id: 'aud', href: '/control/audit-logs', labelKey: 'control.rel.account.aud.l', whyKey: 'control.rel.account.aud.w' },
    { id: 'sys', href: '/control/system-settings?tab=here', labelKey: 'control.rel.account.sys.l', whyKey: 'control.rel.account.sys.w' },
  ],
  'school-detail': [
    { id: 'fees', href: '/control/schools/{id}?tab=fees', labelKey: 'control.rel.school-detail.fees.l', whyKey: 'control.rel.school-detail.fees.w' },
    { id: 'att', href: '/control/schools/{id}?tab=attendance', labelKey: 'control.rel.school-detail.att.l', whyKey: 'control.rel.school-detail.att.w' },
    { id: 'ppl', href: '/control/schools/{id}?tab=people', labelKey: 'control.rel.school-detail.ppl.l', whyKey: 'control.rel.school-detail.ppl.w' },
    { id: 'tix', href: '/control/tickets', labelKey: 'control.rel.school-detail.tix.l', whyKey: 'control.rel.school-detail.tix.w' },
    { id: 'bill', href: '/control/billing-plans?tab=schools', labelKey: 'control.rel.school-detail.bill.l', whyKey: 'control.rel.school-detail.bill.w' },
    { id: 'cost', href: '/control/messaging-cost?tab=spend', labelKey: 'control.rel.school-detail.cost.l', whyKey: 'control.rel.school-detail.cost.w' },
    { id: 'aud', href: '/control/audit-logs', labelKey: 'control.rel.school-detail.aud.l', whyKey: 'control.rel.school-detail.aud.w' },
  ],
};

// The area a /control path belongs to: its first segment, or the school page for /control/schools/<id>. The dashboard has none.
export function relatedAreaOf(pathname: string): string | null {
  const parts = pathname.split('?')[0].split('/').filter(Boolean);
  if (parts[0] !== 'control' || parts.length < 2) return null;
  if (parts[1] === 'schools' && parts.length >= 3) return 'school-detail';
  return parts[1] in CONTROL_RELATED ? parts[1] : null;
}
