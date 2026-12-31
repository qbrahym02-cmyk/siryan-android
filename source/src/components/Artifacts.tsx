import type { Artifact } from "@/lib/types";
import { Icon, type IconName } from "./Icons";

const KIND_ICON: Record<Artifact["kind"], IconName> = {
  plan: "clipboard",
  agent: "bot",
  phone: "phone",
};

/** بطاقة المخرجات: تُعرض داخل المحادثة بعد ردّ المساعد (خطة / خطوات تنفيذ / أوامر جهاز). */
export default function ArtifactCard({ artifact }: { artifact: Artifact }) {
  return (
    <div className="anim-fade-up mt-3 overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_18px_44px_-32px_rgba(0,0,0,0.55)]">
      <div className="flex items-center gap-3 border-b border-line/80 px-4 py-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
          <Icon name={KIND_ICON[artifact.kind]} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="line-clamp-2 text-[13.5px] font-semibold leading-snug">{artifact.title}</div>
          <div className="mt-0.5 truncate text-[11.5px] text-muted">{artifact.meta}</div>
        </div>
        {artifact.kind === "phone" ? (
          <span className="chip">
            <Icon name="bolt" className="h-3 w-3" />
            معاينة
          </span>
        ) : null}
      </div>

      <div className="px-4 py-3.5">
        {artifact.kind === "plan" ? (
          <ol className="space-y-3.5">
            {artifact.steps.map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent-soft text-[11.5px] font-semibold text-accent">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-[13px] font-semibold">{step.title}</span>
                    <span className="whitespace-nowrap rounded-full bg-surface2 px-2 py-0.5 text-[10.5px] text-muted">{step.eta}</span>
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : null}

        {artifact.kind === "agent" ? (
          <ul className="space-y-2.5">
            {artifact.steps.map((step, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                  <Icon name={step.status === "done" ? "check" : "refresh"} className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium">{step.label}</div>
                  <div className="mt-0.5 truncate font-mono text-[11px] text-muted" dir="ltr" style={{ textAlign: "start" }}>
                    {step.tool}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : null}

        {artifact.kind === "phone" ? (
          <ul className="space-y-3">
            {artifact.actions.map((action, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent-soft text-[11.5px] font-semibold text-accent">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium">{action.label}</div>
                  <div className="mt-0.5 text-[12px] leading-relaxed text-muted">{action.detail}</div>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {artifact.kind === "phone" && artifact.note ? (
        <div className="flex items-start gap-2 border-t border-line/70 bg-surface2/60 px-4 py-2.5 text-[11.5px] leading-relaxed text-muted">
          <Icon name="info" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{artifact.note}</span>
        </div>
      ) : null}
    </div>
  );
}
