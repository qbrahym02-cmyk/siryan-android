import { memo, useEffect, useState } from "react";
import type {
  ActionKind,
  Artifact,
  DeviceArtifact,
  DeviceInfoArtifact,
  PlanArtifact,
  TraceArtifact,
} from "../lib/types";
import {
  IconBattery,
  IconBolt,
  IconCheck,
  IconGlobe,
  IconListChecks,
  IconShare,
  IconPhone,
  IconSparkles,
  IconVibrate,
  IconVolume,
  IconX,
} from "./Icons";

const cx = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");

/* ───────────────────────── الخطة ───────────────────────── */
const PlanCard = memo(function PlanCard({ plan, onStart }: { plan: PlanArtifact; onStart: () => void }) {
  return (
    <section className="overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_24px_60px_-36px_rgba(0,0,0,.85)]">
      <header className="flex items-start gap-3 border-b border-line bg-gradient-to-l from-plan/[0.09] to-transparent px-4 py-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-plan/12 text-plan">
          <IconListChecks className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-[15px] font-semibold leading-snug">{plan.title}</h3>
            <span className="chip border-plan/25 bg-plan/10 text-plan">{plan.total}</span>
          </div>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{plan.goal}</p>
        </div>
      </header>

      <ol className="px-4 py-1.5">
        {plan.phases.map((ph, pi) => (
          <li key={pi} className="relative flex gap-3 py-3.5">
            {pi < plan.phases.length - 1 && (
              <span className="absolute bottom-0 start-[15px] top-11 w-px bg-line" aria-hidden="true" />
            )}
            <span className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-plan/30 bg-plan/12 text-[12px] font-semibold text-plan">
              {pi + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="text-[13.5px] font-semibold leading-snug">{ph.title}</h4>
                <span className="shrink-0 text-[10.5px] text-faint">{ph.duration}</span>
              </div>
              <ul className="mt-1.5 space-y-1.5">
                {ph.items.map((it, ii) => (
                  <li key={ii} className="flex gap-2 text-[12.5px] leading-relaxed text-muted">
                    <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-plan/70" aria-hidden="true" />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>

      <footer className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 border-t border-line bg-fg/[0.02] px-4 py-3">
        <button type="button" className="btn-primary py-2 text-[12.5px]" onClick={onStart}>
          <IconBolt className="h-4 w-4" />
          ابدأ التنفيذ
        </button>
        <span className="text-[10.5px] text-faint">يفتح المحادثة في وضع الوكيل</span>
      </footer>
    </section>
  );
});

/* ───────────────────────── خطوات الوكيل ───────────────────────── */
const TraceCard = memo(function TraceCard({ trace, animate }: { trace: TraceArtifact; animate?: boolean }) {
  const n = trace.steps.length;
  const [done, setDone] = useState(animate ? 0 : n);

  useEffect(() => {
    if (!animate) {
      setDone(n);
      return;
    }
    let i = 0;
    setDone(0);
    const id = setInterval(() => {
      i += 1;
      setDone(i);
      if (i >= n) clearInterval(id);
    }, 640);
    return () => clearInterval(id);
  }, [animate, n]);

  const allDone = done >= n;

  return (
    <section className="rounded-3xl border border-line bg-surface/80 px-4 py-3.5">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[12px] font-medium text-muted">
          <IconSparkles className="h-4 w-4 text-agent" />
          {trace.title}
        </div>
        <span
          className={cx(
            "chip",
            allDone ? "border-phone/25 bg-phone/10 text-phone" : "border-agent/25 bg-agent/10 text-agent",
          )}
        >
          {allDone ? "اكتملت الخطوات" : "يعمل الآن…"}
        </span>
      </header>
      <ol className="mt-2.5">
        {trace.steps.map((s, i) => {
          const state = i < done ? "done" : i === done ? "running" : "pending";
          return (
            <li key={i} className="flex items-start gap-2.5 py-1.5">
              <span
                className={cx(
                  "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border",
                  state === "done"
                    ? "border-phone/35 bg-phone/12 text-phone"
                    : state === "running"
                      ? "border-agent/40 bg-agent/10 text-agent"
                      : "border-line text-faint",
                )}
              >
                {state === "done" ? (
                  <IconCheck className="h-3 w-3" />
                ) : state === "running" ? (
                  <span className="h-2 w-2 animate-pulse rounded-full bg-current" />
                ) : (
                  <span className="h-1 w-1 rounded-full bg-current" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={cx(
                    "text-[13px] leading-relaxed",
                    state === "pending" ? "text-faint" : "text-fg/95",
                  )}
                >
                  {s.label}
                </p>
                {s.detail && (
                  <p className="mt-0.5 font-mono text-[10px] text-faint" dir="ltr" style={{ textAlign: "right" }}>
                    {s.detail}
                  </p>
                )}
              </div>
              {state === "running" && (
                <span className="mt-1.5 h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-[1.5px] border-agent/25 border-t-agent" />
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
});

/* ───────────────────────── أدوات التحكّم بالهاتف ───────────────────────── */
function ActionIcon({ kind }: { kind: ActionKind }) {
  const cls = "h-3.5 w-3.5";
  switch (kind) {
    case "open_app":
      return <IconPhone className={cls} />;
    case "open_url":
      return <IconGlobe className={cls} />;
    case "share":
      return <IconShare className={cls} />;
    case "vibrate":
      return <IconVibrate className={cls} />;
    case "torch_on":
    case "torch_off":
      return <IconBolt className={cls} />;
    case "volume_up":
    case "volume_down":
    case "volume_mute":
      return <IconVolume className={cls} />;
    default:
      return <IconBattery className={cls} />;
  }
}

const DeviceCard = memo(function DeviceCard({
  device,
  msgId,
  index,
  onExecute,
  onCancel,
}: {
  device: DeviceArtifact;
  msgId: string;
  index: number;
  onExecute: (msgId: string, index: number) => void;
  onCancel: (msgId: string, index: number) => void;
}) {
  const pending = device.status === "proposed";
  const executing = device.status === "executing";
  const done = device.status === "executed";
  const cancelled = device.status === "cancelled";

  return (
    <section className="overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_24px_60px_-36px_rgba(0,0,0,.85)]">
      <header className="flex items-start gap-3 border-b border-line bg-gradient-to-l from-phone/[0.09] to-transparent px-4 py-3.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-phone/12 text-phone">
          <IconPhone className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-[14.5px] font-semibold">{device.title}</h3>
            <span
              className={cx(
                "chip",
                done
                  ? "border-phone/25 bg-phone/10 text-phone"
                  : pending
                    ? "border-accent/30 bg-accent/10 text-accent"
                    : cancelled
                      ? "border-line text-faint"
                      : "border-agent/25 bg-agent/10 text-agent",
              )}
            >
              {done ? "تم التنفيذ" : pending ? "بانتظار موافقتك" : cancelled ? "أُلغي" : "جارٍ التنفيذ…"}
            </span>
            {device.simulated && <span className="chip border-line text-faint">محاكاة</span>}
          </div>
          <p className="mt-1 text-[12px] leading-relaxed text-muted">{device.summary}</p>
        </div>
      </header>

      <ul className="divide-y divide-line">
        {device.actions.map((a) => (
          <li key={a.id} className="flex items-start gap-3 px-4 py-3">
            <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-line bg-fg/[0.03] text-muted">
              <ActionIcon kind={a.kind} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium leading-snug">{a.label}</p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{a.result || a.detail}</p>
            </div>
            <span className="mt-0.5 shrink-0">
              {a.status === "done" ? (
                <span className="grid h-5 w-5 place-items-center rounded-full bg-phone/12 text-phone">
                  <IconCheck className="h-3 w-3" />
                </span>
              ) : a.status === "failed" ? (
                <span className="grid h-5 w-5 place-items-center rounded-full bg-red-500/12 text-red-400">
                  <IconX className="h-3 w-3" />
                </span>
              ) : a.status === "skipped" ? (
                <span className="chip border-line text-faint">تُخطّي</span>
              ) : pending && a.result === undefined && !executing && !cancelled ? (
                <span className="text-[10px] text-faint">جاهز</span>
              ) : executing ? (
                <span className="block h-3.5 w-3.5 animate-spin rounded-full border-[1.5px] border-phone/25 border-t-phone" />
              ) : (
                <span className="text-[10px] text-faint">—</span>
              )}
            </span>
          </li>
        ))}
      </ul>

      {cancelled && (
        <footer className="border-t border-line px-4 py-2.5 text-[11.5px] text-faint">
          أُلغيت الإجراءات ولم يُلمس الهاتف.
        </footer>
      )}

      {(pending || executing) && (
        <footer className="flex flex-wrap items-center gap-x-2.5 gap-y-2 border-t border-line bg-fg/[0.02] px-4 py-3">
          <button
            type="button"
            className="btn-primary py-2 text-[12.5px]"
            onClick={() => onExecute(msgId, index)}
            disabled={executing}
          >
            {executing ? (
              <>
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current" />
                جارٍ التنفيذ…
              </>
            ) : (
              <>
                <IconBolt className="h-4 w-4" />
                تنفيذ على الهاتف
              </>
            )}
          </button>
          <button
            type="button"
            className="btn-ghost py-2 text-[12.5px]"
            onClick={() => onCancel(msgId, index)}
            disabled={executing}
          >
            إلغاء
          </button>
          <span className="text-[10.5px] text-faint">لن يُنفَّذ شيء دون موافقتك</span>
        </footer>
      )}
    </section>
  );
});

/* ───────────────────────── بطاقة حالة الجهاز ───────────────────────── */
const DeviceInfoCard = memo(function DeviceInfoCard({ info }: { info: DeviceInfoArtifact }) {
  const live = info.source === "native";
  return (
    <section className="overflow-hidden rounded-3xl border border-line bg-surface px-4 py-3.5">
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <h3 className="text-[14px] font-semibold">{info.title}</h3>
        <span
          className={cx(
            "chip",
            live ? "border-phone/25 bg-phone/10 text-phone" : "border-line text-faint",
          )}
        >
          {live ? "قراءة حيّة من النظام" : "قيمة توضيحية"}
        </span>
      </header>
      <dl className="mt-3 grid grid-cols-1 gap-x-5 gap-y-2.5 sm:grid-cols-2">
        {info.rows.map((r) => (
          <div key={r.label} className="flex items-baseline justify-between gap-3 border-b border-line/60 pb-2 last:border-0">
            <dt className="shrink-0 text-[11.5px] text-faint">{r.label}</dt>
            <dd className="min-w-0 truncate text-[12.5px] font-medium" title={r.value}>
              {r.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
});

/* ───────────────────────── المجموعة ───────────────────────── */
export const Artifacts = memo(function Artifacts({
  artifacts,
  msgId,
  msgStatus,
  onExecute,
  onCancel,
  onStartPlan,
}: {
  artifacts?: Artifact[];
  msgId: string;
  msgStatus?: string;
  onExecute: (msgId: string, index: number) => void;
  onCancel: (msgId: string, index: number) => void;
  onStartPlan: (plan: PlanArtifact) => void;
}) {
  if (!artifacts || artifacts.length === 0) return null;
  return (
    <div className="mb-3.5 space-y-3">
      {artifacts.map((a, i) => {
        if (a.kind === "plan") return <PlanCard key={i} plan={a} onStart={() => onStartPlan(a)} />;
        if (a.kind === "trace") return <TraceCard key={i} trace={a} animate={msgStatus === "streaming"} />;
        if (a.kind === "device")
          return (
            <DeviceCard key={i} device={a} msgId={msgId} index={i} onExecute={onExecute} onCancel={onCancel} />
          );
        return <DeviceInfoCard key={i} info={a} />;
      })}
    </div>
  );
});
