"use client";

import { useStepUp } from "@/components/auth/StepUp";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { useWords } from "@/components/app-shell/Words";
import { InfoTip } from "@/components/app-ui/InfoTip";
import { StatusPill } from "@/components/app-ui/StatusPill";
import { Input } from "@/components/ui/Input";
import { ConsoleTabs, Panel as ConsolePanel, StatStrip, StatusChip, TONE_TEXT, type ConsoleTab, type Stat, type Tone } from "@/components/control/console/Console";
import { totals } from "@/lib/ai/usage-view";
import {
  PROVIDER_STATES,
  providerState,
  type ProviderStateResult,
} from "@/lib/ai/provider-state";
import type { LedgerAttempt } from "@/lib/contracts/ai-gateway";
import type { MessageKey } from "@/lib/i18n";
import Link from "next/link";
import { LedgerView } from "./LedgerView";
import { Panel } from "./Panel";
import { PaidCustomers } from "./PaidCustomers";
import { PriceList } from "./PriceList";
import { TestingModeBanner } from "./TestingModeBanner";
import { ProviderList } from "./ProviderList";
import { UsageTable } from "./UsageTable";
import {
  choicesFor,
  STATE_TONE,
  TAP,
  day,
  stateWords,
  type Data,
} from "./shared";
import { WorkloadCard, draftOf } from "./WorkloadCard";

export const AI_TABS = ["overview", "features", "services", "usage", "changes"] as const;
export type AiTab = (typeof AI_TABS)[number];

// Control → AI (C249; G3, C371). Every save goes to /api/control/ai and the page's data is read again from there,
// so what is shown is always what the database holds. A key is typed into a password field, sent once and cleared:
// the page never receives one back. Each service's state is derived from the server's records only
// (src/lib/ai/provider-state.ts); every number shown is a count, a measured time or a token count.

const ERRORS = [
  "account_id_format",
  "token_format",
  "no_encryption_key",
  "provider",
  "key_format",
  "terms_url",
  "in_use",
  "profile",
  "model",
  "voice_model",
  "prompt_version",
  "incomplete",
  "not_cleared_for_minors",
  "cap",
  "not_found",
  "cannot_restore_key",
  "request",
  "aal2",
  "capability",
  "base_url",
  "base_url_private",
  "base_url_dns",
  "no_base_url",
  "no_revision",
  "price",
  "spend",
  "paid_limit",
  "customer",
  "paid_text_only",
];
// M2-5: a content provider's key test (their words are under control.video.ai.err.*).
const TEST_ERRORS = ["no_key", "not_testable"];

const n = (v: number) => v.toLocaleString("en-IN");

// `usageTop` is what the page draws on the server for the Usage tab (tutor use today, speed of answers).
export function AiControls({ initial, tab = "overview", usageTop }: { initial: Data; tab?: AiTab; usageTop?: ReactNode }) {
  const { stepUpFetch } = useStepUp();
  const { t, lang } = useWords();
  const [data, setData] = useState<Data>(initial);
  const [spend, setSpend] = useState(initial.spendAlert === null ? "" : String(initial.spendAlert));
  const [drafts, setDrafts] = useState(() =>
    Object.fromEntries(initial.profiles.map((p) => [p.profileId, draftOf(p)])),
  );
  const [cap, setCap] = useState(
    initial.cap === null ? "" : String(initial.cap),
  );
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  // The time the states are judged at: when the data was read.
  const [readAt, setReadAt] = useState(() => Date.now());

  const read = useCallback(async () => {
    const res = await fetch("/api/control/ai", { cache: "no-store" }).catch(
      () => null,
    );
    const got = res?.ok
      ? ((await res.json().catch(() => null)) as Data | null)
      : null;
    if (got) {
      setData(got);
      setDrafts(
        Object.fromEntries(got.profiles.map((p) => [p.profileId, draftOf(p)])),
      );
      setCap(got.cap === null ? "" : String(got.cap));
      setReadAt(Date.now());
    }
  }, []);

  const send = async (
    payload: Record<string, unknown>,
    done: MessageKey,
    after?: () => void,
  ) => {
    setBusy(true);
    setNote(null);
    const res = await stepUpFetch("/api/control/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => null);
    const got = res ? await res.json().catch(() => null) : null;
    after?.();
    if (!res?.ok) {
      setBusy(false);
      return setNote({
        ok: false,
        text:
          got?.code === "not_cleared_for_minors" && typeof got?.provider === "string"
            ? t("control.ai.err.not_cleared_for_minors_named", { provider: got.provider })
            : ERRORS.includes(got?.code)
              ? t(`control.ai.err.${got.code}` as MessageKey)
              : t("control.ai.err.other"),
      });
    }
    await read();
    setBusy(false);
    setNote({ ok: true, text: t(done) });
  };

  // A provider's key test (M2-5, G1): the answer says whether the provider took the key, never the key.
  const test = async (providerId: string, video: boolean) => {
    setBusy(true);
    setNote(null);
    const res = await stepUpFetch("/api/control/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "test", providerId }),
    }).catch(() => null);
    const got = res ? await res.json().catch(() => null) : null;
    await read();
    setBusy(false);
    if (!res?.ok) {
      const code = got?.code;
      return setNote({
        ok: false,
        text: TEST_ERRORS.includes(code)
          ? t(`control.video.ai.err.${code}` as MessageKey)
          : ERRORS.includes(code)
            ? t(`control.ai.err.${code}` as MessageKey)
            : t("control.ai.err.other"),
      });
    }
    setNote(
      got?.works
        ? { ok: true, text: t("control.video.ai.works") }
        : {
            ok: false,
            // W19-F: a vendor that says the account has no credit (402) gets its own words: the key is fine.
            text: t(
              video ? "control.video.ai.fails" : got?.code === "http_402" ? "control.ai.test.noCredit" : "control.ai.test.fails",
              { code: String(got?.code ?? "") },
            ),
          },
    );
  };

  const { states, lastAttempt } = useMemo(() => {
    const { health, ledger } = data.routing;
    const states: Record<string, ProviderStateResult> = {};
    const lastAttempt: Record<string, LedgerAttempt> = {};
    for (const a of ledger)
      if (
        !lastAttempt[a.providerId] ||
        Number(a.attemptId) > Number(lastAttempt[a.providerId].attemptId)
      )
        lastAttempt[a.providerId] = a;
    for (const p of data.providers) {
      states[p.providerId] = providerState({
        enabled: p.enabled,
        needsKey: p.needsKey,
        hasKey: p.credential !== null,
        test: p.credential
          ? { at: p.credential.testedAt, ok: p.credential.testOk }
          : null,
        health: health.filter((h) => h.providerId === p.providerId),
        attempts: ledger.filter((a) => a.providerId === p.providerId),
        now: readAt,
      });
    }
    return { states, lastAttempt };
  }, [data, readAt]);

  const priced = useMemo(() => new Set(data.prices.map((p) => `${p.providerId}|${p.model}`)), [data.prices]);
  const name = (n: string | null) => n ?? t("control.ai.someone");
  const { today } = totals(data.usage);
  // The overview: counts of what the server holds, nothing else.
  const textProviders = data.providers.filter((p) => p.capability !== "video");
  const stateCounts = PROVIDER_STATES.map((s) => ({
    s,
    n: textProviders.filter((p) => states[p.providerId]?.state === s).length,
  })).filter((x) => x.n > 0);
  // The console numbers (C576): what the server holds, nothing else. A service needs the founder when its circuit is open
  // or its key test failed (fault), or it is out of quota or slow (watch).
  const faultServices = textProviders.filter((p) => ["circuit_open", "test_failed"].includes(states[p.providerId]?.state ?? "")).length;
  const watchServices = textProviders.filter((p) => ["quota", "degraded"].includes(states[p.providerId]?.state ?? "")).length;
  // Features that a backup answered in the recent requests (the ledger's last attempts).
  const onBackup = new Set(data.routing.ledger.filter((a) => a.position > 0 && a.outcome === "ok").map((a) => a.profileId)).size;
  const features = {
    total: data.profiles.length,
    on: data.profiles.filter((p) => p.enabled).length,
    primary: data.profiles.filter((p) => p.providerId).length,
    backup: data.profiles.filter((p) => p.fallback.length > 0).length,
  };

  const href = (id: AiTab) => (id === "overview" ? "/control/ai" : `/control/ai?tab=${id}`);
  const needYou = faultServices + watchServices;
  const stats: Stat[] = [
    { id: "requests", label: t("control.ai.stat.requests"), value: n(today.requests), href: href("usage") },
    { id: "failures", label: t("control.ai.stat.failures"), value: n(today.failures), tone: today.failures > 0 ? "fault" : "ok", href: href("usage") },
    { id: "cost", label: t("control.ai.stat.cost"), value: t("control.ai.stat.usd", { value: data.spentToday.usd.toFixed(2) }), href: href("usage") },
    { id: "unpriced", label: t("control.ai.stat.unpriced"), value: n(data.spentToday.unpriced), tone: data.spentToday.unpriced > 0 ? "watch" : undefined, href: href("services") },
    { id: "features", label: t("control.ai.stat.features"), value: `${features.on}/${features.total}`, note: t("control.ai.stat.featuresNote", { backup: features.backup }), href: href("features") },
    { id: "services", label: t("control.ai.stat.services"), value: n(needYou), tone: faultServices > 0 ? "fault" : watchServices > 0 ? "watch" : "ok", note: t("control.ai.stat.servicesNote", { fault: faultServices, watch: watchServices }), href: href("services") },
  ];
  const tabs: ConsoleTab[] = [
    { id: "overview", label: t("control.ai.tab.overview") },
    { id: "features", label: t("control.ai.tab.features") },
    { id: "services", label: t("control.ai.tab.services"), count: needYou, tone: (faultServices > 0 ? "fault" : "watch") as Tone },
    { id: "usage", label: t("control.ai.tab.usage"), count: today.failures, tone: "fault" },
    { id: "changes", label: t("control.ai.tab.changes") },
  ];

  return (
    <div lang={lang} className="flex flex-col gap-4 text-sm text-slate">
      {/* The outcome of a save sits at the bottom of the window, wherever the page is scrolled (C319). */}
      {note && (
        <p
          role="status"
          data-ai-note
          className={`fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-xl items-center gap-3 rounded-md py-1 pl-4 pr-1 font-semibold shadow-lg ${note.ok ? "border border-slate/20 bg-white text-slate" : "border border-coral-deep/30 bg-white text-coral-deep"}`}
        >
          <span className="flex-1 py-2">{note.text}</span>
          <button
            type="button"
            data-ai-note-close
            className={TAP}
            onClick={() => setNote(null)}
          >
            {t("control.ai.note.close")}
          </button>
        </p>
      )}

      {/* Six numbers for the day, from the counts and the ledger's total; zero is shown as zero. Each opens where it is managed. */}
      <div data-ai-stats>
        <StatStrip stats={stats} label={t("control.ai.stat.aria")} />
      </div>

      <ConsoleTabs tabs={tabs} active={tab} base="/control/ai" label={t("control.ai.tab.aria")} />

      {/* W8-AI: testing mode, first on the screen while it is on (and always on the Overview). */}
      {(tab === "overview" || data.testingMode) && <TestingModeBanner on={data.testingMode} busy={busy} send={send} t={t} />}

      {tab === "overview" && (
        <>
          <div data-ai-overview>
            <ConsolePanel
              id="ai-overview"
              title={t("control.ai.overview.title")}
              actions={
                <>
                  {/* G5 (C373): the Quality Lab, from the screen itself (the header's link is easy to miss). */}
                  <Link
                    href="/control/ai/lab"
                    data-ai-overview-lab
                    className="inline-flex min-h-[44px] items-center rounded-lg border border-slate/20 px-4 font-semibold text-sapphire underline hover:bg-slate/5"
                  >
                    {t("control.ai.overview.lab")}
                  </Link>
                  <InfoTip>{t("control.ai.overview.how")}</InfoTip>
                </>
              }
            >
              <div className="flex flex-col gap-3">
                <p data-ai-overview-features>
                  {t("control.ai.overview.features", features)}
                </p>
                <ul data-ai-overview-states className="flex flex-wrap gap-2">
                  {stateCounts.map(({ s, n: count }) => (
                    <li key={s} data-ai-overview-state={s}>
                      <StatusPill tone={STATE_TONE[s]}>
                        {t("control.ai.overview.stateCount", {
                          state: t(stateWords(s)),
                          count,
                        })}
                      </StatusPill>
                    </li>
                  ))}
                </ul>
                {(onBackup > 0 || faultServices > 0 || today.failures > 0) && (
                  <ul data-ai-insights className="flex flex-col gap-1">
                    {onBackup > 0 && (
                      <li className="flex flex-wrap items-center gap-2">
                        <StatusChip tone="watch">{t("control.ai.insight.chip")}</StatusChip>
                        <Link href={href("usage")} className={`inline-flex min-h-[44px] items-center font-semibold underline ${TONE_TEXT.watch}`}>
                          {t("control.ai.insight.backup", { n: onBackup })}
                        </Link>
                      </li>
                    )}
                    {faultServices > 0 && (
                      <li className="flex flex-wrap items-center gap-2">
                        <StatusChip tone="fault">{t("control.ai.insight.chip")}</StatusChip>
                        <Link href={href("services")} className={`inline-flex min-h-[44px] items-center font-semibold underline ${TONE_TEXT.fault}`}>
                          {t("control.ai.insight.services", { n: faultServices })}
                        </Link>
                      </li>
                    )}
                    {today.failures > 0 && (
                      <li className="flex flex-wrap items-center gap-2">
                        <StatusChip tone="fault">{t("control.ai.insight.chip")}</StatusChip>
                        <Link href={href("usage")} className={`inline-flex min-h-[44px] items-center font-semibold underline ${TONE_TEXT.fault}`}>
                          {t("control.ai.insight.failures", { n: today.failures })}
                        </Link>
                      </li>
                    )}
                  </ul>
                )}
              </div>
            </ConsolePanel>
          </div>

          <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
            <Panel marker="data-ai-cap" title={t("control.ai.cap.title")} how={t("control.ai.cap.how")}>
              <p>
                {data.cap === null
                  ? t("control.ai.cap.notSet")
                  : t("control.ai.cap.current", { value: data.cap })}
              </p>
              <div className="grid gap-2 sm:grid-cols-[minmax(0,12rem)_auto] sm:items-end">
                <Input
                  id="ai-cap"
                  inputMode="numeric"
                  label={t("control.ai.cap.label")}
                  value={cap}
                  onChange={(e) => setCap(e.target.value)}
                />
                <button
                  type="button"
                  data-ai-cap-save
                  disabled={busy || !/^\d{1,4}$/.test(cap.trim())}
                  className={`${TAP} sm:justify-self-start`}
                  onClick={() =>
                    void send(
                      { action: "cap", value: Number(cap.trim()) },
                      "control.ai.saved",
                    )
                  }
                >
                  {t("control.ai.cap.save")}
                </button>
              </div>
            </Panel>

            <Panel marker="data-ai-spend-alert" title={t("control.ai.spend.title")} how={t("control.ai.spend.how")}>
              <p>
                {data.spendAlert === null
                  ? t("control.ai.spend.off")
                  : t("control.ai.spend.current", { value: data.spendAlert.toFixed(2) })}
              </p>
              <p data-ai-spent-today>
                {t("control.ai.spend.today", { value: data.spentToday.usd.toFixed(2), unpriced: data.spentToday.unpriced })}
              </p>
              <div className="grid gap-2 sm:grid-cols-[minmax(0,12rem)_auto_auto] sm:items-end">
                <Input
                  id="ai-spend-alert"
                  inputMode="decimal"
                  label={t("control.ai.spend.label")}
                  value={spend}
                  onChange={(e) => setSpend(e.target.value)}
                />
                <button
                  type="button"
                  data-ai-spend-save
                  disabled={busy || !/^\d{1,5}(\.\d{1,2})?$/.test(spend.trim()) || Number(spend.trim()) <= 0}
                  className={`${TAP} sm:justify-self-start`}
                  onClick={() =>
                    void send(
                      { action: "spend_alert", value: Number(spend.trim()) },
                      "control.ai.saved",
                    )
                  }
                >
                  {t("control.ai.spend.save")}
                </button>
                {data.spendAlert !== null && (
                  <button
                    type="button"
                    data-ai-spend-off
                    disabled={busy}
                    className={`${TAP} sm:justify-self-start`}
                    onClick={() => {
                      setSpend("");
                      void send({ action: "spend_alert", value: null }, "control.ai.saved");
                    }}
                  >
                    {t("control.ai.spend.turnOff")}
                  </button>
                )}
              </div>
            </Panel>
          </div>
        </>
      )}

      {tab === "features" && (
        <section data-ai-profiles className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-x-1">
            <h2 className="text-lg font-bold">{t("control.ai.profile.title")}</h2>
            <InfoTip>{t("control.ai.profile.how")}</InfoTip>
          </div>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {data.profiles.map((p) => (
              <WorkloadCard
                key={p.profileId}
                profile={p}
                revisions={data.routing.revisions.filter(
                  (r) => r.profileId === p.profileId,
                )}
                providerChoices={choicesFor(data, p.needs)}
                modelLists={data.modelLists}
                states={states}
                busy={busy}
                send={send}
                t={t}
                draft={drafts[p.profileId] ?? draftOf(p)}
                setDraft={(d) =>
                  setDrafts((all) => ({ ...all, [p.profileId]: d }))
                }
                paidRoute={data.paidRoutes.find((r) => r.profileId === p.profileId) ?? null}
                priced={priced}
              />
            ))}
          </div>
        </section>
      )}

      {tab === "services" && (
        <>
          <ProviderList
            data={data}
            busy={busy}
            send={send}
            test={test}
            t={t}
            states={states}
            lastAttempt={lastAttempt}
          />
          <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
            <Panel marker="data-ai-prices" title={t("control.ai.price.title")} how={t("control.ai.price.how")}>
              <PriceList data={data} busy={busy} send={send} t={t} />
            </Panel>

            {/* C504: the paid route's monthly limit and who is paying. */}
            <Panel marker="data-ai-paid-panel" title={t("control.ai.paid.title")} how={t("control.ai.paid.how")}>
              <PaidCustomers data={data} busy={busy} send={send} t={t} />
            </Panel>
          </div>
        </>
      )}

      {tab === "usage" && (
        <>
          {usageTop}
          <UsageTable data={data} t={t} />
          <LedgerView ledger={data.routing.ledger} t={t} />
        </>
      )}

      {tab === "changes" && (
        <Panel marker="data-ai-changes" title={t("control.ai.changes.title")}>
          {data.changes.length === 0 && <p>{t("control.ai.changes.none")}</p>}
          <ul className="flex flex-col gap-2">
            {data.changes.map((c) => (
              <li
                key={c.auditId}
                data-ai-change
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate/10 p-3"
              >
                <span>
                  {t("control.ai.changes.line", {
                    what: t(`control.ai.change.${c.action}` as MessageKey),
                    target: c.target ?? "",
                    date: day(c.at),
                    name: name(c.byName),
                  })}
                </span>
                {c.canUndo ? (
                  <button
                    type="button"
                    data-ai-undo
                    disabled={busy}
                    className={TAP}
                    onClick={() =>
                      void send(
                        { action: "undo", auditId: c.auditId },
                        "control.ai.undone",
                      )
                    }
                  >
                    {t("control.ai.changes.undo")}
                  </button>
                ) : (
                  c.action === "ai.credential_set" && (
                    <span className="text-slate/70">
                      {t("control.ai.changes.keyNoUndo")}
                    </span>
                  )
                )}
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
