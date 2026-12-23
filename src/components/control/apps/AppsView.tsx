import Link from 'next/link';
import type { ReactNode } from 'react';
import { BannerForm, FlagEditor, KillSwitch, ReasonButton, UndoButton, VersionForm } from '@/components/control/apps/AppsPanels';
import { Panel, StatusChip } from '@/components/control/console/Console';
import { Badge } from '@/components/ui/Badge';
import { APP_IDS, WHOLE_APP, flagOn, type AppId } from '@/lib/contracts/app-flags';
import { familyModuleRows, toAppFlag, type ControlApps, type FlagRow, type LiveBuild } from '@/lib/control/apps';
import { isMessageKey, t, type Lang, type MessageKey } from '@/lib/i18n';

// Control → Apps (docs/family-app/10 §2, M1-7). Drawn on the server from loadControlApps: for each app its version,
// the whole-app switch, its modules with who sees them, its banner, then the staff-preview accounts and the recent
// changes with Undo. "On now" is worked out by flagOn, the one function the apps themselves use.

const locale = (lang: Lang) => (lang === 'hi' ? 'hi-IN' : 'en-IN');
const when = (lang: Lang, iso: string) => new Intl.DateTimeFormat(locale(lang), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date(iso));
const NOTE = 'max-w-prose text-sm text-slate/70';
const EVERYONE = { accountId: null, isPreview: false } as const;

function audienceWords(lang: Lang, f: FlagRow): string {
  if (f.audience === 'percent') return t(lang, 'control.apps.audience.percentValue', { n: f.audience_percent ?? 0 });
  if (f.audience === 'schools') return t(lang, 'control.apps.audience.schoolsValue', { n: f.audience_schools?.length ?? 0 });
  return t(lang, `control.apps.audience.${f.audience}` as MessageKey);
}

function Summary({ lang, flag, live, now, everSet = true }: { lang: Lang; flag: FlagRow; live: boolean; now: Date; everSet?: boolean }): ReactNode {
  // A built module with no saved switch is on for everyone (C230-Z), except one marked off by default (the Focus Lock,
  // C305), which stays off until it is switched on here; saving a switch decides from then.
  if (!everSet)
    return flag.enabled ? (
      <><Badge variant="success">{t(lang, 'control.apps.module.on')}</Badge> {t(lang, 'control.apps.module.neverSet')}</>
    ) : (
      <><Badge variant="warning">{t(lang, 'control.apps.module.off')}</Badge> {t(lang, 'control.apps.module.neverSetOff')}</>
    );
  return (
    <>
      <Badge variant={live ? 'success' : 'warning'}>{live ? t(lang, 'control.apps.module.on') : t(lang, 'control.apps.module.off')}</Badge> {audienceWords(lang, flag)}
      {flag.ends_at && <> · {t(lang, new Date(flag.ends_at).getTime() <= now.getTime() ? 'control.apps.endsAt.ended' : 'control.apps.endsAt.summary', { when: when(lang, flag.ends_at) })}</>}
      {flag.reason && <> · {t(lang, 'control.apps.lastReason', { reason: flag.reason })}</>}
    </>
  );
}

export const APPS_TABS = ['health', 'family', 'teacher', 'school_web', 'preview', 'changes'] as const;
export type AppsTab = (typeof APPS_TABS)[number];

// The counts the page's strip and tabs show, from the one read: switches that are off, banners running, preview accounts.
export function appsSummary(data: ControlApps, now: Date) {
  const appOff = APP_IDS.filter((app) => {
    const whole = data.flags.find((f) => f.app === app && f.module === WHOLE_APP) ?? null;
    return !flagOn(whole ? toAppFlag(whole) : undefined, EVERYONE, now);
  });
  const family = data.flags.filter((f) => f.app === 'family');
  const familyModules = familyModuleRows(family);
  const modulesOff = familyModules.filter(({ flag, everSet }) => !(everSet ? flagOn(toAppFlag(flag), EVERYONE, now) : flag.enabled)).length;
  return { appOff, modulesOff, modules: familyModules.length, banners: data.banners.length, preview: data.preview.length, changes: data.changes.length, undoable: data.changes.filter((c) => c.undoable && !c.undone).length };
}

// `tab` omitted draws every part in order (the whole screen); the page gives one tab at a time (C576).
export function AppsView({ data, build, lang, now, tab }: { data: ControlApps; build: LiveBuild; lang: Lang; now: Date; tab?: Exclude<AppsTab, 'health'> }) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {APP_IDS.filter((app) => !tab || tab === app).map((app) => (
        <AppSection key={app} app={app} data={data} build={build} lang={lang} now={now} />
      ))}
      {(!tab || tab === 'preview') && (
        <Panel id="apps-preview" title={t(lang, 'control.apps.preview.heading')} meta={t(lang, 'control.apps.preview.purpose')}>
          {data.preview.length === 0 ? (
            <p className={NOTE}>{t(lang, 'control.apps.preview.none')}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {data.preview.map((p) => (
                <li key={p.account_id} data-preview-account={p.account_id} className="flex flex-col gap-2 rounded-xl border border-slate/10 p-3">
                  <p className="break-all text-sm text-slate">{t(lang, 'control.apps.preview.row', { account: p.account_id, by: p.added_by, when: when(lang, p.added_at) })}</p>
                  <ReasonButton url="/api/control/apps/preview/remove" field="accountId" id={p.account_id} label={t(lang, 'control.apps.preview.remove')} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
      {(!tab || tab === 'changes') && (
        <Panel id="apps-changes" title={t(lang, 'control.apps.changes.heading')}>
          {data.changes.length === 0 ? (
            <p className={NOTE}>{t(lang, 'control.apps.changes.none')}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {data.changes.map((c) => (
                <li key={c.audit_id} data-change={c.audit_id} className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-slate/10 p-3">
                  <div className="min-w-0">
                    <p className="break-words text-sm text-slate">
                      {t(lang, 'control.apps.changes.row', {
                        what: isMessageKey(`control.apps.action.${c.event_action}`) ? t(lang, `control.apps.action.${c.event_action}` as MessageKey) : c.event_action,
                        target: c.target_id ?? '',
                        when: when(lang, c.occurred_at),
                        who: c.actor_name ?? t(lang, 'control.apps.changes.unknownWho'),
                      })}
                    </p>
                    {c.reason && <p className={NOTE}>{t(lang, 'control.apps.changes.reason', { reason: c.reason })}</p>}
                  </div>
                  {c.undone ? <Badge>{t(lang, 'control.apps.changes.undone')}</Badge> : c.undoable ? <UndoButton auditId={c.audit_id} /> : null}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
    </div>
  );
}

function AppSection({ app, data, build, lang, now }: { app: AppId; data: ControlApps; build: LiveBuild; lang: Lang; now: Date }) {
  const flags = data.flags.filter((f) => f.app === app);
  const whole = flags.find((f) => f.module === WHOLE_APP) ?? null;
  // The Family app lists every built module of its registry, set or not (C230-V); the other apps list their saved rows.
  const modules = app === 'family' ? familyModuleRows(flags) : flags.filter((f) => f.module !== WHOLE_APP).map((flag) => ({ flag, everSet: true }));
  const wholeLive = flagOn(whole ? toAppFlag(whole) : undefined, EVERYONE, now);
  const banners = data.banners.filter((b) => b.app === app);
  const isFamily = app === 'family';
  return (
    <div data-app={app} className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-extrabold text-slate">{t(lang, `control.apps.app.${app}` as MessageKey)}</h2>
        <StatusChip tone={wholeLive ? 'ok' : 'fault'}>{t(lang, wholeLive ? 'control.apps.module.on' : 'control.apps.module.off')}</StatusChip>
      </div>
      {!isFamily && <p className={NOTE}>{t(lang, 'control.apps.notRead')}</p>}

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <Panel id={`apps-${app}-version`} title={t(lang, 'control.apps.version.heading')}>
          <div className="flex flex-col gap-3">
            <p className="text-sm text-slate">
              {t(lang, 'control.apps.build')}:{' '}
              <span data-build={app} className="font-semibold">
                {build.commit ?? t(lang, 'control.apps.build.unknown')}
              </span>
              {build.commit && build.deployedAt && <> · {t(lang, 'control.apps.build.deployed', { when: when(lang, build.deployedAt) })}</>}
            </p>
            <VersionForm app={app} current={data.minShell[app]} />
          </div>
        </Panel>
        <Panel id={`apps-${app}-kill`} title={t(lang, 'control.apps.kill.heading')}>
          <KillSwitch app={app} flag={whole} live={wholeLive} />
        </Panel>
      </div>

      <Panel id={`apps-${app}-modules`} title={t(lang, 'control.apps.modules.heading')} meta={modules.length > 0 ? t(lang, 'control.apps.modules.count', { n: modules.length }) : undefined}>
        <div className="flex flex-col gap-3">
          {!isFamily && (
            <p className={NOTE}>
              {t(lang, 'control.apps.modules.perSchool')}{' '}
              <Link href="/control/schools" className="inline-flex min-h-[44px] items-center font-semibold text-royal underline">
                {t(lang, 'control.apps.modules.link')}
              </Link>
            </p>
          )}
          {modules.length === 0 ? (
            <p className={NOTE}>{t(lang, 'control.apps.modules.none')}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {modules.map(({ flag: f, everSet }) => {
                const live = everSet ? flagOn(toAppFlag(f), EVERYONE, now) : f.enabled;
                const key = `control.apps.module.label.${f.module}`;
                const label = isMessageKey(key) ? t(lang, key) : undefined;
                return <FlagEditor key={f.module} flag={f} label={label} live={live} schools={data.schools} summary={<Summary lang={lang} flag={f} live={live} now={now} everSet={everSet} />} />;
              })}
            </ul>
          )}
        </div>
      </Panel>

      <Panel id={`apps-${app}-banner`} title={t(lang, 'control.apps.banner.heading')} meta={banners.length > 0 ? t(lang, 'control.apps.banner.running', { n: banners.length }) : undefined}>
        <div className="flex flex-col gap-3">
          {banners.length === 0 ? (
            <p className={NOTE}>{t(lang, 'control.apps.banner.none')}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {banners.map((b) => (
                <li key={b.banner_id} data-banner={b.banner_id} className="flex flex-col gap-2 rounded-xl border border-slate/10 p-3">
                  <p className="text-sm text-slate">
                    <Badge variant={b.tone === 'warning' ? 'warning' : 'neutral'}>{t(lang, `control.apps.banner.tone.${b.tone}` as MessageKey)}</Badge> {lang === 'hi' ? b.text_hi : b.text_en}
                  </p>
                  <p className={NOTE}>{t(lang, 'control.apps.banner.window', { from: when(lang, b.starts_at), to: when(lang, b.ends_at) })}</p>
                  <ReasonButton url="/api/control/apps/banners/end" field="bannerId" id={b.banner_id} label={t(lang, 'control.apps.banner.end')} />
                </li>
              ))}
            </ul>
          )}
          <BannerForm app={app} />
        </div>
      </Panel>
    </div>
  );
}
