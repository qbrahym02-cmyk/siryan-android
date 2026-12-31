import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { FontPref, ThemePref } from "../lib/types";
import { APP_CODENAME, APP_VERSION } from "../lib/platform";
import { useSiryan } from "../lib/store";
import { SKILLS, SKILL_CATEGORIES } from "../data/skills";
import {
  IconCheck,
  IconDownload,
  IconGrid,
  IconMonitor,
  IconMoon,
  IconRefresh,
  IconRocket,
  IconSearch,
  IconSettings,
  IconSparkles,
  IconSun,
  IconX,
} from "./Icons";

const cx = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");

/* ───────────────────────── لوحة منسدلة/نافذة ───────────────────────── */
export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  icon,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center desk:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div className="sheet-panel relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[1.75rem] border border-line bg-bg2 shadow-[var(--shadow)] desk:mb-6 desk:max-w-[38rem] desk:rounded-[1.75rem]">
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-line2 desk:hidden" aria-hidden="true" />
        <header className="flex shrink-0 items-start gap-3 px-5 pb-3 pt-4">
          {icon && (
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-accent/12 text-accent">{icon}</span>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="text-[17px] font-bold leading-snug">{title}</h2>
            {subtitle && <p className="mt-1 text-[12px] leading-relaxed text-muted">{subtitle}</p>}
          </div>
          <button type="button" className="icon-btn icon-btn-sm" onClick={onClose} aria-label="إغلاق">
            <IconX className="h-4 w-4" />
          </button>
        </header>
        <div className="chat-scroll min-h-0 flex-1 overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
        {footer && (
          <footer className="shrink-0 border-t border-line px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="mb-2 text-[11.5px] font-semibold tracking-wide text-faint">{children}</h3>;
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx(
        "relative h-6 w-11 shrink-0 rounded-full border transition-colors",
        checked ? "border-accent/60 bg-accent/80" : "border-line2 bg-fg/10",
      )}
    >
      <span
        className="absolute top-1/2 block h-[18px] w-[18px] -translate-y-1/2 rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,.35)] transition-all"
        style={{ insetInlineStart: checked ? "calc(100% - 21px)" : "3px" }}
      />
    </button>
  );
}

/* ───────────────────────── الإعدادات ───────────────────────── */
export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, setSettings, checkUpdate, simulateUpdate, showToast } = useSiryan();
  const s = state.settings;

  const themes: { id: ThemePref; label: string; Icon: typeof IconMoon }[] = [
    { id: "dark", label: "داكن", Icon: IconMoon },
    { id: "light", label: "فاتح", Icon: IconSun },
    { id: "system", label: "تلقائي", Icon: IconMonitor },
  ];
  const fonts: { id: FontPref; label: string; sample: string }[] = [
    { id: "sm", label: "صغير", sample: "text-[12px]" },
    { id: "md", label: "متوسط", sample: "text-[14px]" },
    { id: "lg", label: "كبير", sample: "text-[16px]" },
  ];

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="الإعدادات"
      subtitle="المظهر، حجم النصوص، التحديثات، وخصوصية المحرّك."
      icon={<IconSettings className="h-5 w-5" />}
    >
      <section>
        <SectionTitle>المظهر</SectionTitle>
        <div className="grid grid-cols-3 gap-2">
          {themes.map((t) => {
            const active = s.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSettings({ theme: t.id })}
                className={cx(
                  "flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-[12px] font-medium transition",
                  active ? "border-accent/50 bg-accent/10 text-fg" : "border-line bg-surface text-muted hover:border-line2 hover:text-fg",
                )}
              >
                <t.Icon className="h-[18px] w-[18px]" />
                {t.label}
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-5">
        <SectionTitle>حجم نص المحادثة</SectionTitle>
        <div className="flex items-center gap-1.5 rounded-2xl border border-line bg-surface p-1.5">
          {fonts.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={s.font === f.id}
              onClick={() => setSettings({ font: f.id })}
              className={cx(
                "flex-1 rounded-xl px-2 py-1.5 font-medium transition",
                f.sample,
                s.font === f.id ? "bg-fg/10 text-fg" : "text-muted hover:text-fg",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-5">
        <SectionTitle>اللمسات</SectionTitle>
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
          <div className="min-w-0">
            <p className="text-[13px] font-medium">اهتزاز خفيف عند الإرسال</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted">يعمل داخل تطبيق أندرويد، ويُتجاهل حيث لا يدعمه المتصفح.</p>
          </div>
          <Switch label="اهتزاز خفيف عند الإرسال" checked={s.haptics} onChange={(v) => setSettings({ haptics: v })} />
        </div>
      </section>

      <section className="mt-5">
        <SectionTitle>التحديث عن بُعد</SectionTitle>
        <div className="rounded-2xl border border-line bg-surface px-4 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] font-semibold">الإصدار الحالي</p>
            <span className="chip border-line text-muted">
              v{APP_VERSION} · {APP_CODENAME}
            </span>
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
            يقرأ التطبيق ملف الإصدار عند التشغيل وعند كل عودة إليه. إن نُشر إصدار أحدث يظهر شريط أعلى صندوق المحادثة،
            وزرّه ينقلك إلى تنزيل النسخة الجديدة.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn-ghost py-2 text-[12px]" onClick={() => void checkUpdate(true)}>
              <IconRefresh className="h-3.5 w-3.5" />
              التحقّق الآن
            </button>
            <button type="button" className="btn-ghost py-2 text-[12px]" onClick={simulateUpdate}>
              <IconRocket className="h-3.5 w-3.5" />
              محاكاة وصول تحديث
            </button>
            <button
              type="button"
              className="btn-ghost py-2 text-[12px]"
              onClick={() => {
                showToast("يفتح رابط تنزيل أحدث نسخة");
                simulateUpdate();
              }}
            >
              <IconDownload className="h-3.5 w-3.5" />
              رابط التنزيل
            </button>
          </div>
        </div>
      </section>

      <section className="mt-5">
        <SectionTitle>المحرّك والخصوصية</SectionTitle>
        <ul className="space-y-2 rounded-2xl border border-line bg-surface px-4 py-3.5 text-[11.5px] leading-relaxed text-muted">
          <li className="flex gap-2">
            <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-phone" />
            بلا مفاتيح API على الجهاز، وبلا حسابات خارجية للدخول.
          </li>
          <li className="flex gap-2">
            <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-phone" />
            المحادثات والإعدادات تُحفظ في التخزين المحلي فقط ولا تُرسل إلى أي خادم.
          </li>
          <li className="flex gap-2">
            <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-phone" />
            المحرّك الحالي محليّ تجريبي. يمكن ربطه لاحقًا بخدمة تتحكّم فيها دون تخزين أي مفتاح داخل التطبيق.
          </li>
          <li className="flex gap-2">
            <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-phone" />
            التحكّم بالهاتف لا ينفّذ أي إجراء قبل موافقتك الصريحة على بطاقة الإجراء داخل المحادثة.
          </li>
        </ul>
      </section>

      <p className="mt-5 text-center text-[10.5px] leading-relaxed text-faint">
        سِريان {APP_VERSION} «{APP_CODENAME}» — {state.device?.native ? "يعمل داخل تطبيق أندرويد" : "نسخة الويب/المعاينة"}
      </p>
    </Sheet>
  );
}

/* ───────────────────────── مكتبة المهارات ───────────────────────── */
const PAGE = 40;

export function SkillsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, toggleSkill } = useSiryan();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("all");
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    setLimit(PAGE);
  }, [q, cat]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return SKILLS.filter((s) => {
      if (cat !== "all" && s.c !== cat) return false;
      if (!needle) return true;
      return s.t.toLowerCase().includes(needle) || s.d.toLowerCase().includes(needle) || s.id.includes(needle);
    });
  }, [q, cat]);

  const visible = filtered.slice(0, limit);
  const catLabel = (id: string) => SKILL_CATEGORIES.find((c) => c.id === id)?.label || id;
  const installed = state.installed;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="مكتبة المهارات"
      subtitle={`${SKILLS.length} مهارة في ${SKILL_CATEGORIES.length} تصنيفًا. ثبّت ما يخدم عملك، ويُضاف إلى سياق المحادثات التالية.`}
      icon={<IconGrid className="h-5 w-5" />}
    >
      <div className="sticky top-0 z-10 -mx-1 bg-bg2/95 px-1 pb-2 backdrop-blur">
        <div className="flex items-center gap-2 rounded-xl border border-line bg-surface px-2.5">
          <IconSearch className="h-4 w-4 shrink-0 text-faint" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث عن مهارة (بالإنجليزية)"
            aria-label="بحث في المهارات"
            className="h-10 min-w-0 flex-1 bg-transparent text-[12.5px] outline-none placeholder:text-faint"
          />
          {q && (
            <button
              type="button"
              aria-label="مسح البحث"
              className="grid h-5 w-5 place-items-center rounded-full text-faint hover:bg-fg/10 hover:text-fg"
              onClick={() => setQ("")}
            >
              <IconX className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="no-scrollbar -mx-1 mt-2.5 flex gap-1.5 overflow-x-auto px-1 pb-1">
          <button
            type="button"
            onClick={() => setCat("all")}
            aria-pressed={cat === "all"}
            className={cx(
              "chip shrink-0 px-2.5 py-1 text-[11px] transition",
              cat === "all" ? "border-accent/50 bg-accent/12 text-accent" : "border-line text-muted hover:text-fg",
            )}
          >
            الكل · {SKILLS.length}
          </button>
          {SKILL_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              aria-pressed={cat === c.id}
              className={cx(
                "chip shrink-0 px-2.5 py-1 text-[11px] transition",
                cat === c.id ? "border-accent/50 bg-accent/12 text-accent" : "border-line text-muted hover:text-fg",
              )}
            >
              {c.label} · {c.n}
            </button>
          ))}
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-2 text-[10.5px] text-faint">
          <span>
            مثبّتة: <strong className="font-semibold text-fg/80">{installed.length}</strong>
          </span>
          <span>{filtered.length} نتيجة</span>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line px-4 py-8 text-center">
          <p className="text-[13px] font-medium text-muted">لا مهارات بهذا البحث</p>
          <p className="mt-1.5 text-[11.5px] text-faint">أسماء المهارات ووصفها بالإنجليزية — جرّب «react» أو «sql».</p>
        </div>
      ) : (
        <ul>
          {visible.map((s) => {
            const on = installed.includes(s.id);
            return (
              <li key={s.id} className="flex items-start gap-3 border-b border-line px-0.5 py-3 last:border-0">
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold leading-snug" dir="ltr" style={{ textAlign: "right" }}>
                    {s.t}
                  </p>
                  <p className="clamp-2 mt-0.5 text-[11.5px] leading-relaxed text-muted" dir="ltr" style={{ textAlign: "right" }}>
                    {s.d}
                  </p>
                  <p className="mt-1.5 text-[10px] text-faint">
                    {catLabel(s.c)} · <span dir="ltr">{s.id}</span>
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={`${on ? "إلغاء تثبيت" : "تثبيت"} مهارة ${s.t}`}
                  onClick={() => toggleSkill(s.id)}
                  className={cx(
                    "mt-0.5 shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition active:scale-95",
                    on ? "border-accent/50 bg-accent/15 text-accent" : "border-line text-muted hover:border-line2 hover:text-fg",
                  )}
                >
                  {on ? "مثبّتة" : "تثبيت"}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {filtered.length > visible.length && (
        <button
          type="button"
          className="btn-ghost mt-3 w-full py-2.5 text-[12.5px]"
          onClick={() => setLimit((v) => v + PAGE)}
        >
          عرض المزيد ({filtered.length - visible.length})
        </button>
      )}
    </Sheet>
  );
}

/* ───────────────────────── ما الجديد ───────────────────────── */
export function ChangelogSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const items: { title: string; desc: string }[] = [
    { title: "محادثة أنقى", desc: "شريط جانبي هادئ، مساحة محادثة مركّزة، وبلا شريط سفلي أو لوحة تحكّم فوري." },
    { title: "زر + يجمع الأوضاع", desc: "تخطيط · وكيل · هاتف من قائمة صغيرة واحدة، مع شريحة تُظهر الوضع الحالي." },
    { title: "بطاقات حيّة", desc: "خطة بمراحل، خطوات تنفيذ تظهر تباعًا، وبطاقة إجراء على الهاتف بانتظار موافقتك." },
    { title: "تحكّم حقيقي بالهاتف", desc: "جسر أندرويد أصلي: فتح التطبيقات والروابط، الصوت، الفلاش، الاهتزاز، المشاركة، وقراءة حالة الجهاز." },
    { title: "مكتبة 557 مهارة", desc: "بحث وتصنيف وتثبيت، والمهارات المثبّتة تُشار إليها داخل الردود." },
    { title: "تحديث عن بُعد", desc: "فحص تلقائي لملف الإصدار عند التشغيل والعودة للتطبيق، مع شريط تحديث ورابط APK." },
    { title: "بلا BYOK", desc: "لا حقول مفاتيح ولا أسرار على الجهاز. المحادثات محلية، والمحرّك الحالي تجريبي." },
    { title: "تفاصيل صغيرة", desc: "وضع داكن/فاتح/تلقائي، حجم نص، إدخال صوتي، إرفاق ملفات نصية، نسخ الكود، إعادة التوليد، وتعديل رسائلك." },
  ];
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`ما الجديد في ${APP_VERSION} «${APP_CODENAME}»`}
      subtitle="ملخّص سريع لما تغيّر في هذه النسخة."
      icon={<IconSparkles className="h-5 w-5" />}
    >
      <ul className="space-y-2.5">
        {items.map((it) => (
          <li key={it.title} className="rounded-2xl border border-line bg-surface px-4 py-3">
            <p className="text-[13px] font-semibold">{it.title}</p>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">{it.desc}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-center text-[10.5px] leading-relaxed text-faint">
        رابط تحديث النسخ يبقى ثابتًا: releases/download/android-latest/siryan-android.apk
      </p>
    </Sheet>
  );
}

/* ───────────────────────── شريط التحديث ───────────────────────── */
export function UpdateBanner() {
  const { updateAvailable, dismissUpdate, installUpdate } = useSiryan();
  if (!updateAvailable) return null;
  return (
    <div className="mx-auto mb-2 w-full max-w-[760px] px-3">
      <div className="fade-up flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-accent/30 bg-accent/[0.09] px-3.5 py-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent">
          <IconRocket className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-1.5 text-[12.5px] font-semibold">
            إصدار جديد {updateAvailable.version} جاهز
            {updateAvailable.simulated && <span className="chip border-line text-faint">تجربة</span>}
            {updateAvailable.size && <span className="chip border-line text-faint">{updateAvailable.size}</span>}
          </p>
          <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
            {updateAvailable.notes ? "حدِّث الآن لتحصل على آخر التحسينات." : "اضغط لتحديث التطبيق."}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" className="btn-primary px-3.5 py-1.5 text-[12px]" onClick={installUpdate}>
            تحديث الآن
          </button>
          <button type="button" className="icon-btn icon-btn-sm" aria-label="تجاهل التحديث" onClick={dismissUpdate}>
            <IconX className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── إشعار خفيف ───────────────────────── */
export function Toast() {
  const { state } = useSiryan();
  if (!state.toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed left-1/2 top-[max(4.75rem,calc(env(safe-area-inset-top)+4.25rem))] z-[80] w-full max-w-[92vw] -translate-x-1/2 px-4"
    >
      <div
        key={state.toast.id}
        className="toast-in mx-auto w-fit rounded-full border border-line bg-surface2/95 px-4 py-2 text-center text-[12.5px] font-medium text-fg shadow-[0_18px_50px_-20px_rgba(0,0,0,.8)] backdrop-blur-xl"
      >
        {state.toast.text}
      </div>
    </div>
  );
}

/* ───────────────────────── تأكيد ───────────────────────── */
export function ConfirmDialog({
  open,
  title,
  desc,
  confirmLabel = "تأكيد",
  cancelLabel = "إلغاء",
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  desc?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center p-5" role="alertdialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} aria-hidden="true" />
      <div className="pop-in relative w-full max-w-[22rem] rounded-3xl border border-line bg-bg2 p-5 shadow-[var(--shadow)]">
        <h2 className="text-[16px] font-bold">{title}</h2>
        {desc && <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{desc}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-ghost py-2 text-[12.5px]" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-red-500/90 px-4 py-2 text-[12.5px] font-semibold text-white transition hover:bg-red-500 active:scale-[.98]"
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

