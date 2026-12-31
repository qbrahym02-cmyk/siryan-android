import { useEffect, useState, type ReactNode } from "react";
import { SKILLS } from "@/lib/skills";
import { useApp } from "@/lib/store";
import type { ThemePref } from "@/lib/types";
import { APP_VERSION, fetchRemoteVersion, isNewer } from "@/lib/update";
import { Icon, type IconName } from "./Icons";

/* ------------------------------------------------------------------ */
/*  نافذة عامة: منزلقة من الأسفل على الهاتف، ومركزية على سطح المكتب     */
/* ------------------------------------------------------------------ */

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  size = "md",
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  size?: "md" | "lg";
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className={`anim-sheet relative flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-[28px] border border-line bg-surface shadow-2xl sm:rounded-[28px] ${
          size === "lg" ? "sm:max-w-[580px]" : "sm:max-w-[500px]"
        }`}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-line sm:hidden" />
        <div className="flex items-start gap-3 px-5 pb-4 pt-4 sm:pt-5">
          <div className="min-w-0 flex-1">
            <h2 className="text-[17px] font-semibold">{title}</h2>
            {subtitle ? <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{subtitle}</p> : null}
          </div>
          <button type="button" onClick={onClose} className="icon-btn -me-1 -mt-1 shrink-0" aria-label="إغلاق" title="إغلاق">
            <Icon name="x" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">{children}</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  تأكيد الحذف                                                        */
/* ------------------------------------------------------------------ */

export function ConfirmDialog({
  title,
  message,
  confirmLabel = "تأكيد",
  danger = false,
  onConfirm,
  onCancel,
}: {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-5" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onCancel} />
      <div className="anim-pop relative w-full max-w-[380px] rounded-[26px] border border-line bg-surface p-5 shadow-2xl">
        <h2 className="text-[16px] font-semibold">{title}</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">{message}</p>
        <div className="mt-5 flex gap-2">
          <button type="button" className="btn btn-ghost flex-1" onClick={onCancel}>
            إلغاء
          </button>
          <button type="button" className={`btn flex-1 ${danger ? "btn-danger" : "btn-primary"}`} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  مكتبة المهارات                                                     */
/* ------------------------------------------------------------------ */

export function SkillsSheet({ onClose }: { onClose: () => void }) {
  const { settings, updateSettings } = useApp();

  function toggle(id: string) {
    const active = settings.skills.includes(id);
    updateSettings({ skills: active ? settings.skills.filter((s) => s !== id) : [...settings.skills, id] });
  }

  return (
    <Modal
      title="مهارات سيريان"
      subtitle={`مكتبة مدمجة تعمل دون اتصال — ${settings.skills.length} مفعّلة من ${SKILLS.length}.`}
      onClose={onClose}
      size="lg"
    >
      <div className="space-y-2" data-testid="skills-sheet">
        {SKILLS.map((skill) => {
          const on = settings.skills.includes(skill.id);
          return (
            <button
              key={skill.id}
              type="button"
              role="switch"
              aria-checked={on}
              data-testid={`skill-${skill.id}`}
              onClick={() => toggle(skill.id)}
              className={`flex w-full items-start gap-3 rounded-2xl border p-3 text-start transition-colors ${
                on ? "border-accent/40 bg-accent-soft/40" : "border-line bg-surface hover:bg-surface2/60"
              }`}
            >
              <span
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-colors ${
                  on ? "bg-accent text-accent-fg" : "bg-surface2 text-muted"
                }`}
              >
                <Icon name={skill.icon} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="text-[13.5px] font-medium">{skill.title}</span>
                  <span className="text-[10.5px] text-muted">{skill.category}</span>
                </span>
                <span className="mt-0.5 block text-[12px] leading-relaxed text-muted">{skill.desc}</span>
              </span>
              <span
                className={`relative mt-1 inline-flex h-6 w-10 shrink-0 rounded-full transition-colors ${
                  on ? "bg-accent" : "bg-line"
                }`}
              >
                <span
                  className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all"
                  style={{ insetInlineStart: on ? "calc(100% - 1.375rem)" : "0.125rem" }}
                />
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-4 flex items-start gap-2 rounded-2xl bg-surface2/70 px-3.5 py-3 text-[11.5px] leading-relaxed text-muted">
        <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          المهارات مدمجة في التطبيق. يستخدمها سيريان تلقائيًا لتوسيع خطوات التنفيذ في وضع «وكيل»، ولتجهيز أوامر
          الجهاز في وضع «هاتف».
        </span>
      </p>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/*  الإعدادات                                                          */
/* ------------------------------------------------------------------ */

const THEME_OPTIONS: { id: ThemePref; label: string; icon: IconName }[] = [
  { id: "light", label: "فاتح", icon: "sun" },
  { id: "dark", label: "داكن", icon: "moon" },
  { id: "system", label: "النظام", icon: "monitor" },
];

export function SettingsSheet({ onClose, onOpenSkills }: { onClose: () => void; onOpenSkills: () => void }) {
  const { settings, updateSettings, user, signOut, toast } = useApp();
  const [url, setUrl] = useState(settings.serverUrl);
  const [checking, setChecking] = useState(false);
  const remote = settings.serverUrl;
  const dirty = url.trim() !== settings.serverUrl;

  function saveServer() {
    const next = url.trim();
    updateSettings({ serverUrl: next });
    setUrl(next);
    toast(next ? "تم حفظ عنوان الخدمة" : "تمت العودة إلى المحرك المدمج");
  }

  async function checkUpdates() {
    setChecking(true);
    const info = await fetchRemoteVersion();
    setChecking(false);
    if (!info) {
      toast("تعذّر الوصول إلى خادم التحديثات");
      return;
    }
    toast(isNewer(info.version, APP_VERSION) ? `يتوفّر إصدار أحدث ${info.version}` : `أنت على أحدث إصدار (${APP_VERSION})`);
  }

  return (
    <Modal title="الإعدادات" subtitle="المظهر والمحرك والمهارات — كل شيء يُحفظ على جهازك." onClose={onClose}>
      <div className="space-y-6">
        <section>
          <h3 className="text-[12.5px] font-semibold">المظهر</h3>
          <div className="mt-2 grid grid-cols-3 gap-1 rounded-2xl bg-surface2 p-1">
            {THEME_OPTIONS.map((option) => {
              const active = settings.theme === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateSettings({ theme: option.id })}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[12.5px] transition-colors ${
                    active ? "bg-surface font-medium text-ink shadow-sm" : "text-muted hover:text-ink"
                  }`}
                >
                  <Icon name={option.icon} className="h-4 w-4" />
                  {option.label}
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <h3 className="text-[12.5px] font-semibold">المحرك</h3>
          <div className="mt-2 rounded-2xl border border-line bg-surface2/50 p-4">
            <div className="flex flex-wrap items-center gap-2 text-[12.5px] font-medium">
              <span className="h-2 w-2 rounded-full bg-accent" />
              {remote ? "خدمة سيريان المتصلة" : "محرّك المعاينة المحلي"}
              <span className="chip">{remote ? "متصل" : "معاينة"}</span>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
              {remote
                ? "تُرسل الرسائل إلى العنوان الذي حدّدته. لا تُخزَّن أي مفاتيح API على جهازك."
                : "يعمل دون اتصال ويولّد ردود معاينة محلية. اربط خدمتك للحصول على إجابات كاملة من نموذج سيريان."}
            </p>
            <label htmlFor="siryan-server" className="mt-3 block text-[11.5px] font-medium">
              عنوان خدمة سيريان (اختياري)
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="siryan-server"
                dir="ltr"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://api.example.com/chat"
                className="field min-w-0 flex-1"
              />
              <button type="button" onClick={saveServer} disabled={!dirty} className="btn btn-soft shrink-0 disabled:opacity-50">
                حفظ
              </button>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              يُرسل التطبيق طلب POST يحتوي الرسائل والوضع والمهارات، ويقرأ الردّ من الحقل reply في JSON.
            </p>
          </div>
        </section>

        <section>
          <h3 className="text-[12.5px] font-semibold">المهارات</h3>
          <button
            type="button"
            onClick={onOpenSkills}
            className="mt-2 flex w-full items-center gap-3 rounded-2xl border border-line bg-surface2/50 px-3.5 py-3 text-start transition-colors hover:border-accent/40 hover:bg-surface"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
              <Icon name="bolt" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-medium">إدارة المهارات</span>
              <span className="block text-[11.5px] text-muted">
                {settings.skills.length} مفعّلة من {SKILLS.length}
              </span>
            </span>
            <span className="chip">تخصيص</span>
          </button>
        </section>

        <section>
          <h3 className="text-[12.5px] font-semibold">الحساب</h3>
          <div className="mt-2 flex items-center gap-3 rounded-2xl border border-line bg-surface2/50 px-3.5 py-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface text-muted">
              <Icon name="user" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-medium">{user?.name ?? "ضيف"}</div>
              <div className="truncate text-[11.5px] text-muted">
                {user?.guest ? "وضع الضيوف — بلا بريد" : user?.email || "—"}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                signOut();
                onClose();
              }}
              className="btn btn-ghost shrink-0"
            >
              <Icon name="logout" className="h-4 w-4" />
              خروج
            </button>
          </div>
        </section>

        <section>
          <h3 className="text-[12.5px] font-semibold">عن التطبيق</h3>
          <div className="mt-2 overflow-hidden rounded-2xl border border-line">
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-[12.5px]">
              <span className="text-muted">الإصدار</span>
              <span className="font-medium" dir="ltr">
                {APP_VERSION} · Aurora
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-line/70 px-3.5 py-2.5 text-[12.5px]">
              <span className="text-muted">الواجهة</span>
              <span className="font-medium">عربية (RTL)</span>
            </div>
            <a
              href="#/showcase"
              className="flex items-center gap-2 border-t border-line/70 px-3.5 py-2.5 text-[12.5px] text-accent"
            >
              <Icon name="gallery" className="h-4 w-4" />
              معرض الواجهة والتنزيلات
              <Icon name="external" className="ms-auto h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={checkUpdates}
              className="flex w-full items-center gap-2 border-t border-line/70 px-3.5 py-2.5 text-start text-[12.5px] text-muted transition-colors hover:bg-surface2/60"
            >
              <Icon name="refresh" className={`h-4 w-4 ${checking ? "animate-spin" : ""}`} />
              {checking ? "جارٍ فحص التحديثات…" : "فحص التحديثات"}
            </button>
          </div>
        </section>
      </div>
    </Modal>
  );
}
