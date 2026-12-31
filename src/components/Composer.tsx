import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import type { Attachment, Mode } from "../lib/types";
import {
  IconArrowUp,
  IconCheck,
  IconChevronDown,
  IconFileText,
  IconMic,
  IconPaperclip,
  IconPlus,
  IconStop,
  IconX,
  MODE_META,
  MODE_ORDER,
  ModeIcon,
} from "./Icons";

const cx = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");
const MAX_TEXT = 8000;

interface SpeechResultLike {
  length: number;
  [i: number]: { 0?: { transcript: string } };
}
interface SpeechEventLike {
  results: SpeechResultLike;
}
interface Recognizer {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}
type RecognizerCtor = new () => Recognizer;

function getRecognizer(): RecognizerCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognizerCtor; webkitSpeechRecognition?: RecognizerCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

interface ComposerProps {
  mode: Mode;
  onModeChange: (m: Mode) => void;
  onSend: (text: string, attachment?: Attachment) => void;
  onStop: () => void;
  streaming: boolean;
  onToast: (text: string) => void;
  forceMenuOpen?: boolean;
}

export function Composer({
  mode,
  onModeChange,
  onSend,
  onStop,
  streaming,
  onToast,
  forceMenuOpen,
}: ComposerProps) {
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState<Attachment | undefined>(undefined);
  const [menuOpen, setMenuOpen] = useState(false);
  const [listening, setListening] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<Recognizer | null>(null);
  const textRef = useRef("");
  const baseRef = useRef("");
  const meta = MODE_META[mode];

  /* حجم تلقائي للمساحة */
  useEffect(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [text]);

  /* فتح/إغلاق القائمة عند طلب العرض التوضيحي */
  useEffect(() => {
    setMenuOpen(!!forceMenuOpen);
  }, [forceMenuOpen]);

  /* إغلاق القائمة عند النقر خارجها */
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  /* تنظيف الميكروفون عند الخروج */
  useEffect(
    () => () => {
      try {
        recRef.current?.abort?.();
      } catch {
        /* تجاهل */
      }
    },
    [],
  );

  const updateText = (v: string) => {
    textRef.current = v;
    setText(v);
  };

  const closeMenu = () => setMenuOpen(false);

  const canSend = !!(text.trim() || attachment);

  const submit = () => {
    if (streaming) return;
    if (!canSend) return;
    const outgoing = text;
    const att = attachment;
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {
        /* تجاهل */
      }
      setListening(false);
    }
    updateText("");
    setAttachment(undefined);
    setMenuOpen(false);
    if (taRef.current) taRef.current.style.height = "auto";
    onSend(outgoing.trim(), att);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Escape") {
      closeMenu();
      return;
    }
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      if (coarse) return; // في الهاتف: Enter يُضيف سطرًا جديدًا
      e.preventDefault();
      submit();
    }
  };

  const pickFile = () => {
    fileRef.current?.click();
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) {
      onToast("حجم الملف كبير — الحدّ 2 ميغابايت");
      return;
    }
    const textLike =
      /\.(txt|md|markdown|csv|json|log|yml|yaml|ts|tsx|js|jsx|css|html|py|sql)$/i.test(f.name) ||
      (f.type || "").startsWith("text/");
    let content: string | undefined;
    if (textLike) {
      try {
        content = (await f.text()).slice(0, MAX_TEXT);
      } catch {
        content = undefined;
      }
    }
    setAttachment({ name: f.name, size: f.size, text: content });
    if (!content) onToast("أُرفق الملف. تلخيص محتوى الملفات غير النصية غير متاح في النسخة المحلية");
  };

  const toggleVoice = () => {
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {
        /* تجاهل */
      }
      setListening(false);
      return;
    }
    const Ctor = getRecognizer();
    if (!Ctor) {
      onToast("الإدخال الصوتي غير متاح في هذا الجهاز");
      return;
    }
    try {
      const rec = new Ctor();
      recRef.current = rec;
      rec.lang = "ar-SA";
      rec.interimResults = true;
      rec.continuous = true;
      baseRef.current = textRef.current ? textRef.current.trimEnd() + " " : "";
      rec.onresult = (ev) => {
        let said = "";
        for (let i = 0; i < ev.results.length; i++) {
          const alt = ev.results[i][0];
          if (alt?.transcript) said += alt.transcript + " ";
        }
        updateText((baseRef.current + said).replace(/\s+/g, " ").trimStart());
      };
      rec.onerror = () => {
        setListening(false);
        onToast("تعذّر التقاط الصوت — تحقّق من إذن الميكروفون");
      };
      rec.onend = () => setListening(false);
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      onToast("تعذّر بدء الإدخال الصوتي");
    }
  };

  return (
    <div className="relative mx-auto w-full max-w-[760px] px-3">
      <div
        ref={rootRef}
        className="relative rounded-[1.65rem] border border-line bg-surface2/95 shadow-[0_20px_55px_-28px_rgba(0,0,0,.8)] backdrop-blur-xl transition-colors focus-within:border-accent/35"
      >
        {/* قائمة + : اختيار الوضع */}
        {menuOpen && (
          <div
            id="mode-menu"
            role="menu"
            aria-label="اختيار وضع المحادثة"
            className="pop-in absolute bottom-[calc(100%+10px)] start-0 z-30 w-[min(19.5rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-line bg-surface2 p-1.5 shadow-[0_30px_80px_-24px_rgba(0,0,0,.85)]"
          >
            <p className="px-2.5 pb-1.5 pt-2 text-[10.5px] font-medium text-faint">وضع المحادثة</p>
            {MODE_ORDER.map((m) => {
              const mm = MODE_META[m];
              const active = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => {
                    onModeChange(m);
                    closeMenu();
                  }}
                  className={cx(
                    "flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-start transition-colors",
                    active ? "bg-fg/[0.06]" : "hover:bg-fg/[0.045]",
                  )}
                >
                  <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-xl", mm.tile)}>
                    <mm.Icon className="h-[18px] w-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[13px] font-semibold">
                      {mm.label}
                      {active && <IconCheck className="h-3.5 w-3.5 text-accent" />}
                    </span>
                    <span className="mt-0.5 block text-[11.5px] leading-relaxed text-muted">{mm.menuHint}</span>
                  </span>
                </button>
              );
            })}
            <div className="my-1.5 h-px bg-line" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                closeMenu();
                pickFile();
              }}
              className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-start transition-colors hover:bg-fg/[0.045]"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-fg/[0.05] text-muted">
                <IconPaperclip className="h-[18px] w-[18px]" />
              </span>
              <span className="flex-1 text-[13px] font-medium">إرفاق ملف</span>
              <span className="text-[10.5px] text-faint">TXT · MD · CSV</span>
            </button>
          </div>
        )}

        {/* المرفق */}
        {attachment && (
          <div className="flex items-center gap-2 px-3 pt-3">
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-xl border border-line bg-fg/[0.04] px-2.5 py-1.5 text-[11.5px] text-muted">
              <IconFileText className="h-3.5 w-3.5 shrink-0 text-accent" />
              <span className="truncate">{attachment.name}</span>
              <button
                type="button"
                aria-label="إزالة المرفق"
                className="ms-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full text-faint transition hover:bg-fg/10 hover:text-fg"
                onClick={() => setAttachment(undefined)}
              >
                <IconX className="h-3 w-3" />
              </button>
            </span>
          </div>
        )}

        <label className="sr-only" htmlFor="composer-input">
          نص الرسالة
        </label>
        <textarea
          id="composer-input"
          ref={taRef}
          value={text}
          onChange={(e) => updateText(e.target.value)}
          onKeyDown={onKeyDown}
          rows={1}
          enterKeyHint="enter"
          placeholder={meta.placeholder}
          className="block max-h-[200px] w-full resize-none bg-transparent px-4 pb-1 pt-3.5 text-[calc(0.96rem*var(--fs,1))] leading-[1.8] text-fg outline-none placeholder:text-faint"
        />

        <div className="flex items-center gap-1 px-2 pb-2 pt-1">
          <button
            type="button"
            className="icon-btn"
            aria-label="اختيار الوضع أو إرفاق ملف"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-controls="mode-menu"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <IconPlus className={cx("h-5 w-5 transition-transform duration-200", menuOpen && "rotate-45")} />
          </button>

          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-controls="mode-menu"
            onClick={() => setMenuOpen((v) => !v)}
            className={cx(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[7px] text-[11.5px] font-medium transition hover:brightness-110",
              meta.chip,
            )}
            title="تغيير وضع المحادثة"
          >
            <ModeIcon mode={mode} className="h-3.5 w-3.5" />
            {meta.label}
            <IconChevronDown className="h-3 w-3 opacity-60" />
          </button>

          <span className="min-w-1 flex-1" />

          {canSend && !streaming && (
            <span className="hidden text-[10.5px] text-faint md:inline">Enter للإرسال</span>
          )}

          <button
            type="button"
            className={cx(
              "icon-btn",
              listening && "bg-accent/15 text-accent ring-2 ring-accent/30",
            )}
            aria-label={listening ? "إيقاف الإدخال الصوتي" : "الإدخال الصوتي"}
            aria-pressed={listening}
            onClick={toggleVoice}
          >
            <IconMic className={cx("h-[19px] w-[19px]", listening && "animate-pulse")} />
          </button>

          {streaming ? (
            <button
              type="button"
              aria-label="إيقاف توليد الرد"
              onClick={onStop}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-fg text-bg transition hover:opacity-90 active:scale-95"
            >
              <IconStop className="h-[15px] w-[15px]" />
            </button>
          ) : (
            <button
              type="button"
              aria-label="إرسال الرسالة"
              onClick={submit}
              disabled={!canSend}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent2 via-accent to-accent3 text-[#1c0c04] shadow-[0_10px_24px_-10px_var(--accent)] transition hover:brightness-110 active:scale-95 disabled:opacity-35 disabled:shadow-none"
            >
              <IconArrowUp className="h-[19px] w-[19px]" strokeWidth={2.1} />
            </button>
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".txt,.md,.markdown,.csv,.json,.log,.yml,.yaml,.ts,.tsx,.js,.jsx,.css,.html,.py,.sql,text/*"
          className="hidden"
          onChange={onFile}
          tabIndex={-1}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
