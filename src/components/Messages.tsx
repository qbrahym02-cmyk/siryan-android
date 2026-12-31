import { memo, useState } from "react";
import type { Message, PlanArtifact } from "../lib/types";
import { copyText, formatTime } from "../lib/platform";
import { Artifacts } from "./Artifacts";
import { Markdown } from "./Markdown";
import {
  IconCheck,
  IconCopy,
  IconFileText,
  IconPencil,
  IconRefresh,
  Logo,
  MODE_META,
  ModeIcon,
} from "./Icons";

const cx = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");

export function Typing({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 py-1 text-[12.5px] text-muted" role="status" aria-live="polite">
      <span>{label}</span>
      <span className="dots inline-flex items-center text-accent" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
    </div>
  );
}

export interface MessageItemProps {
  message: Message;
  isLast: boolean;
  onRegenerate: () => void;
  onEdit: (id: string, text: string) => void;
  onExecute: (msgId: string, idx: number) => void;
  onCancel: (msgId: string, idx: number) => void;
  onStartPlan: (plan: PlanArtifact) => void;
}

export const MessageItem = memo(function MessageItem({
  message: m,
  isLast,
  onRegenerate,
  onEdit,
  onExecute,
  onCancel,
  onStartPlan,
}: MessageItemProps) {
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(m.text);
  const streaming = m.status === "streaming";

  const copy = async (value: string) => {
    const ok = await copyText(value);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  /* ───── رسالة المستخدم ───── */
  if (m.role === "user") {
    return (
      <article className="group fade-up flex flex-col items-start gap-1.5">
        <div className="max-w-[90%] rounded-[1.35rem] rounded-ss-md bg-user px-4 py-2.5 text-[calc(0.96rem*var(--fs,1))] leading-[1.85] text-fg">
          {m.attachment && !editing && (
            <span className="mb-1.5 flex w-fit max-w-full items-center gap-1.5 rounded-lg bg-fg/[0.06] px-2 py-1 text-[11px] text-muted">
              <IconFileText className="h-3.5 w-3.5 shrink-0 text-accent" />
              <span className="truncate">{m.attachment.name}</span>
            </span>
          )}
          {editing ? (
            <div className="w-[min(74vw,30rem)] space-y-2">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={3}
                autoFocus
                aria-label="تعديل نص الرسالة"
                className="w-full resize-none rounded-xl border border-line bg-surface/80 px-3 py-2 text-[13.5px] leading-relaxed outline-none focus:border-accent/50"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn-primary px-3.5 py-1.5 text-[12px]"
                  onClick={() => {
                    const t = draft.trim();
                    if (!t) return;
                    setEditing(false);
                    onEdit(m.id, t);
                  }}
                >
                  إرسال
                </button>
                <button
                  type="button"
                  className="btn-ghost px-3.5 py-1.5 text-[12px]"
                  onClick={() => {
                    setEditing(false);
                    setDraft(m.text);
                  }}
                >
                  إلغاء
                </button>
              </div>
            </div>
          ) : (
            <p className="whitespace-pre-wrap break-words">{m.text}</p>
          )}
        </div>
        {!editing && (
          <div className="flex items-center gap-0.5 ps-1 opacity-100 transition-opacity desk:opacity-0 desk:group-focus-within:opacity-100 desk:group-hover:opacity-100">
            <button
              type="button"
              className="icon-btn icon-btn-sm"
              aria-label="نسخ الرسالة"
              onClick={() => void copy(m.text)}
            >
              {copied ? <IconCheck className="h-3.5 w-3.5 text-phone" /> : <IconCopy className="h-3.5 w-3.5" />}
            </button>
            {isLast && m.status !== "streaming" && (
              <button
                type="button"
                className="icon-btn icon-btn-sm"
                aria-label="تعديل الرسالة وإعادة الإرسال"
                onClick={() => {
                  setDraft(m.text);
                  setEditing(true);
                }}
              >
                <IconPencil className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </article>
    );
  }

  /* ───── رسالة المساعد ───── */
  const meta = m.mode ? MODE_META[m.mode] : null;
  const hasBody = !!m.text;

  return (
    <article className="group fade-up">
      <header className="mb-2 flex items-center gap-2">
        <Logo size={24} />
        <span className="text-[12px] font-semibold">سِريان</span>
        {meta && (
          <span className={cx("chip border px-1.5 py-0.5 text-[10px]", meta.chip)}>
            <ModeIcon mode={m.mode as keyof typeof MODE_META} className="h-3 w-3" />
            {meta.label}
          </span>
        )}
        <span className="ms-auto text-[10px] text-faint">{formatTime(m.createdAt)}</span>
      </header>

      <Artifacts
        artifacts={m.artifacts}
        msgId={m.id}
        msgStatus={m.status}
        onExecute={onExecute}
        onCancel={onCancel}
        onStartPlan={onStartPlan}
      />

      {hasBody && <Markdown text={m.text} streaming={streaming} />}

      {streaming && !hasBody && <Typing label={m.artifacts?.length ? "أكتب الرد" : "أفكّر"} />}

      {m.status === "error" && !hasBody && (
        <p className="text-[13px] leading-relaxed text-red-400">تعذّر إكمال الرد. أعد المحاولة بعد لحظة.</p>
      )}

      {!streaming && (
        <footer className="mt-2 flex items-center gap-0.5 opacity-100 transition-opacity desk:opacity-0 desk:group-focus-within:opacity-100 desk:group-hover:opacity-100">
          {hasBody && (
            <button
              type="button"
              className="icon-btn icon-btn-sm"
              aria-label="نسخ الرد"
              onClick={() => void copy(m.text)}
            >
              {copied ? <IconCheck className="h-3.5 w-3.5 text-phone" /> : <IconCopy className="h-3.5 w-3.5" />}
            </button>
          )}
          {m.status === "stopped" && <span className="chip me-1 border-line text-faint">توقّف التوليد</span>}
          {isLast && (
            <button
              type="button"
              className="icon-btn icon-btn-sm"
              aria-label="إعادة توليد الرد"
              onClick={onRegenerate}
            >
              <IconRefresh className="h-3.5 w-3.5" />
            </button>
          )}
        </footer>
      )}
    </article>
  );
});
