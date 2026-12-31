import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MODES, modeMeta } from "@/lib/modes";
import type { Mode } from "@/lib/types";
import { Icon } from "./Icons";

interface ComposerProps {
  mode: Mode;
  onModeChange: (mode: Mode) => void;
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  streaming: boolean;
}

/**
 * صندوق المحادثة: نص + زر «+» لاختيار الوضع (وكيل / تخطيط / هاتف) + زر الإرسال.
 * لا يوجد أي شريط سفلي هنا؛ كل التحكم داخل المحادثة.
 */
export default function Composer({ mode, onModeChange, value, onChange, onSend, onStop, streaming }: ComposerProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const meta = modeMeta(mode);

  useLayoutEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [value]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (event: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  function choose(next: Mode) {
    onModeChange(next);
    setMenuOpen(false);
    window.requestAnimationFrame(() => areaRef.current?.focus());
  }

  function submit() {
    if (streaming || !value.trim()) return;
    onSend();
  }

  return (
    <div className="relative shrink-0" style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 8px)" }}>
      <div
        className="pointer-events-none absolute inset-x-0 -top-12 h-12"
        style={{ background: "linear-gradient(to top, var(--bg) 35%, transparent)" }}
      />
      <div className="relative mx-auto w-full max-w-[760px] px-3 sm:px-6">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
          className="rounded-[26px] border border-line bg-surface p-2 shadow-[var(--shadow-soft)] transition-colors focus-within:border-accent/50"
        >
          <textarea
            ref={areaRef}
            data-testid="composer-input"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                submit();
              }
            }}
            rows={1}
            dir="auto"
            enterKeyHint="send"
            placeholder={meta.placeholder}
            aria-label="نص الرسالة"
            className="block max-h-[168px] w-full resize-none border-0 bg-transparent px-2.5 pb-1 pt-2 text-[15px] leading-[1.8] outline-none placeholder:text-muted"
          />
          <div className="flex items-center gap-1.5 px-0.5 pt-1">
            <div ref={wrapRef} className="relative flex items-center gap-1.5">
              <button
                type="button"
                data-testid="mode-button"
                aria-label="اختيار الوضع"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-surface2/70 text-ink transition-colors hover:bg-surface2 active:scale-95"
              >
                <Icon
                  name="plus"
                  className={`h-[18px] w-[18px] transition-transform duration-200 ${menuOpen ? "rotate-45" : ""}`}
                />
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-label={`الوضع الحالي: ${meta.label}`}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-accent-soft px-3 text-[12.5px] font-medium text-accent transition-colors hover:bg-accent-soft/70"
              >
                <Icon name={meta.icon} className="h-4 w-4" />
                {meta.label}
              </button>

              {menuOpen ? (
                <div
                  data-testid="mode-menu"
                  role="menu"
                  aria-label="أوضاع المحادثة"
                  className="anim-pop absolute bottom-[calc(100%+12px)] start-0 z-40 w-[min(19rem,calc(100vw-2.5rem))] rounded-2xl border border-line bg-surface p-1.5 shadow-[var(--shadow-soft)]"
                >
                  <div className="px-3 pb-1.5 pt-2 text-[11px] font-medium text-muted">وضع المحادثة</div>
                  {MODES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={item.id === mode}
                      data-testid={`mode-${item.id}`}
                      onClick={() => choose(item.id)}
                      className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-start transition-colors ${
                        item.id === mode ? "bg-accent-soft/60" : "hover:bg-surface2"
                      }`}
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                        <Icon name={item.icon} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13.5px] font-medium leading-snug">{item.label}</span>
                        <span className="mt-0.5 block text-[11.5px] leading-snug text-muted">{item.desc}</span>
                      </span>
                      {item.id === mode ? <Icon name="check" className="h-4 w-4 shrink-0 text-accent" /> : null}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <span className="hidden truncate px-1 text-[11px] text-muted sm:inline">
              Enter يرسل · Shift+Enter ينزل سطرًا
            </span>
            <div className="flex-1" />

            {streaming ? (
              <button
                type="button"
                data-testid="stop-button"
                onClick={onStop}
                aria-label="إيقاف التوليد"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-bg transition active:scale-95"
              >
                <Icon name="stop" className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="submit"
                data-testid="send-button"
                disabled={!value.trim()}
                aria-label="إرسال الرسالة"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-accent-fg transition enabled:hover:brightness-110 active:scale-95 disabled:bg-surface2 disabled:text-muted"
              >
                <Icon name="arrowUp" className="h-[18px] w-[18px]" />
              </button>
            )}
          </div>
        </form>
        <p className="px-2 pb-0.5 pt-2 text-center text-[11px] leading-relaxed text-muted">
          سيريان مساعد ذكي وقد يخطئ — تحقّق من المعلومات المهمة.
        </p>
      </div>
    </div>
  );
}
