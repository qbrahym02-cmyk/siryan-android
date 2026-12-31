import { useEffect, useMemo, useState } from "react";
import type { Conversation } from "../lib/types";
import { APP_VERSION, isNative } from "../lib/platform";
import { useSiryan } from "../lib/store";
import { SKILLS } from "../data/skills";
import { ConfirmDialog } from "./Sheets";
import {
  IconExternal,
  IconGrid,
  IconLogOut,
  IconMore,
  IconPanel,
  IconPencil,
  IconPin,
  IconPlus,
  IconSearch,
  IconSettings,
  IconSparkles,
  IconTrash,
  IconX,
  Logo,
  ModeIcon,
  MODE_META,
} from "./Icons";

const cx = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");
const DAY = 86_400_000;

interface Callbacks {
  onCloseMobile: () => void;
  onOpenSkills: () => void;
  onOpenSettings: () => void;
  onOpenChangelog: () => void;
  onOpenShowcase: () => void;
}

interface SidebarProps extends Callbacks {
  mobileOpen: boolean;
}

function groupConversations(convs: Conversation[], query: string): { label: string; items: Conversation[] }[] {
  const q = query.trim().toLowerCase();
  const sorted = [...convs].sort((a, b) =>
    a.pinned === b.pinned ? b.updatedAt - a.updatedAt : a.pinned ? -1 : 1,
  );
  if (q) {
    const items = sorted.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.text.toLowerCase().includes(q)) ||
        (c.messages.some((m) => (m.artifacts || []).some((a) => a.kind === "plan" && a.title.toLowerCase().includes(q)))),
    );
    return [{ label: items.length ? `نتائج البحث · ${items.length}` : "نتائج البحث", items }];
  }
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const t0 = start.getTime();
  const groups: { label: string; items: Conversation[] }[] = [];
  const pinned = sorted.filter((c) => c.pinned);
  if (pinned.length) groups.push({ label: "المثبّتة", items: pinned });
  const rest = sorted.filter((c) => !c.pinned);
  const buckets: [string, (c: Conversation) => boolean][] = [
    ["اليوم", (c) => c.updatedAt >= t0],
    ["أمس", (c) => c.updatedAt >= t0 - DAY && c.updatedAt < t0],
    ["آخر 7 أيام", (c) => c.updatedAt >= t0 - 7 * DAY && c.updatedAt < t0 - DAY],
    ["أقدم", (c) => c.updatedAt < t0 - 7 * DAY],
  ];
  for (const [label, test] of buckets) {
    const items = rest.filter(test);
    if (items.length) groups.push({ label, items });
  }
  return groups;
}

export function Sidebar({ mobileOpen, ...cbs }: SidebarProps) {
  const { state, setSettings } = useSiryan();
  const [query, setQuery] = useState("");
  const collapsed = state.settings.sidebarCollapsed;

  return (
    <>
      {/* سطح المكتب: شريط ثابت */}
      <aside
        aria-label="المحادثات"
        className={cx(
          "relative hidden h-full shrink-0 flex-col overflow-hidden border-s border-line/70 bg-bg2/60 desk:flex",
          "transition-[width,opacity] duration-300 ease-out",
          collapsed ? "w-0 opacity-0" : "w-[19.5rem] opacity-100",
        )}
      >
        {!collapsed && (
          <SidebarInner
            variant="desktop"
            query={query}
            setQuery={setQuery}
            {...cbs}
            onCloseMobile={() => undefined}
            onCollapse={() => setSettings({ sidebarCollapsed: true })}
          />
        )}
      </aside>

      {/* الهاتف: درج منسحب من اليمين */}
      <div className="desk:hidden">
        <div
          className={cx("scrim", mobileOpen && "is-open")}
          onClick={cbs.onCloseMobile}
          aria-hidden="true"
        />
        <aside
          className={cx("drawer-panel flex flex-col overflow-hidden border-s border-line bg-bg2", mobileOpen && "is-open")}
          role="dialog"
          aria-modal="true"
          aria-label="القائمة والمحادثات"
          aria-hidden={!mobileOpen}
          inert={!mobileOpen}
        >
          <SidebarInner variant="mobile" query={query} setQuery={setQuery} {...cbs} />
        </aside>
      </div>
    </>
  );
}

interface InnerProps extends Callbacks {
  variant: "desktop" | "mobile";
  query: string;
  setQuery: (q: string) => void;
  onCollapse?: () => void;
}

function SidebarInner({
  variant,
  query,
  setQuery,
  onCloseMobile,
  onOpenSkills,
  onOpenSettings,
  onOpenChangelog,
  onOpenShowcase,
  onCollapse,
}: InnerProps) {
  const {
    state,
    activeConversation,
    newChat,
    selectChat,
    deleteChat,
    renameChat,
    togglePin,
    signOut,
    showToast,
  } = useSiryan();
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");
  const [pendingDelete, setPendingDelete] = useState<Conversation | null>(null);

  const groups = useMemo(() => groupConversations(state.conversations, query), [state.conversations, query]);
  const total = state.conversations.length;
  const user = state.user;

  useEffect(() => {
    if (!menuFor) return;
    const close = () => setMenuFor(null);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [menuFor]);

  const startRename = (c: Conversation) => {
    setMenuFor(null);
    setRenaming(c.id);
    setRenameText(c.title);
  };

  const commitRename = (id: string) => {
    const t = renameText.trim();
    if (t) renameChat(id, t);
    setRenaming(null);
  };

  const initial = (user?.name || "س").trim().charAt(0);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* الترويسة */}
      <div className="flex items-center gap-2 px-3 pb-2 pt-[max(0.85rem,env(safe-area-inset-top))]">
        <div className="flex min-w-0 items-center gap-2.5">
          <Logo size={30} />
          <div className="min-w-0 leading-none">
            <p className="text-[16px] font-bold leading-none">سِريان</p>
            <p className="mt-1 text-[9px] font-medium tracking-[0.2em] text-faint" dir="ltr">
              SIRYAN
            </p>
          </div>
        </div>
        <span className="flex-1" />
        {variant === "desktop" ? (
          <button type="button" className="icon-btn icon-btn-sm" aria-label="طي الشريط الجانبي" onClick={onCollapse}>
            <IconPanel className="h-4 w-4" />
          </button>
        ) : (
          <button type="button" className="icon-btn icon-btn-sm" aria-label="إغلاق القائمة" onClick={onCloseMobile}>
            <IconX className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* محادثة جديدة */}
      <div className="px-3 pb-2">
        <button
          type="button"
          onClick={() => {
            newChat();
            onCloseMobile();
          }}
          className="group flex w-full items-center gap-2.5 rounded-2xl border border-line bg-surface px-3 py-2.5 text-start text-[13px] font-semibold transition hover:border-accent/40 hover:bg-surface2 active:scale-[.99]"
        >
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent2 to-accent3 text-[#1c0c04] shadow-[0_8px_18px_-8px_var(--accent)]">
            <IconPlus className="h-4 w-4" strokeWidth={2.3} />
          </span>
          محادثة جديدة
          <span className="ms-auto text-[10.5px] font-normal text-faint opacity-0 transition group-hover:opacity-100">
            بداية نظيفة
          </span>
        </button>
      </div>

      {/* البحث */}
      <div className="px-3 pb-1.5">
        <div className="flex items-center gap-2 rounded-xl border border-transparent bg-fg/[0.045] px-2.5 transition-colors focus-within:border-line2">
          <IconSearch className="h-4 w-4 shrink-0 text-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث في المحادثات"
            aria-label="بحث في المحادثات"
            className="h-9 min-w-0 flex-1 bg-transparent text-[12.5px] outline-none placeholder:text-faint"
          />
          {query && (
            <button
              type="button"
              aria-label="مسح البحث"
              onClick={() => setQuery("")}
              className="grid h-5 w-5 place-items-center rounded-full text-faint transition hover:bg-fg/10 hover:text-fg"
            >
              <IconX className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* المحادثات */}
      <nav className="chat-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-3" aria-label="سجل المحادثات">
        {groups.map((g) => (
          <div key={g.label}>
            <p className="px-2.5 pb-1 pt-3 text-[10px] font-medium tracking-wide text-faint">{g.label}</p>
            {g.items.length === 0 ? (
              <div className="mx-1 rounded-2xl border border-dashed border-line px-3 py-5 text-center">
                <p className="text-[12px] text-muted">لا محادثات مطابقة</p>
                <p className="mt-1 text-[10.5px] text-faint">جرّب كلمة أخرى أو ابدأ محادثة جديدة</p>
              </div>
            ) : (
              <ul className="space-y-0.5">
                {g.items.map((c) => {
                  const active = activeConversation?.id === c.id;
                  const meta = MODE_META[c.mode];
                  return (
                    <li key={c.id} className="group relative">
                      {renaming === c.id ? (
                        <div className="flex items-center gap-1.5 rounded-xl border border-accent/40 bg-surface px-2 py-1.5">
                          <input
                            value={renameText}
                            onChange={(e) => setRenameText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") commitRename(c.id);
                              if (e.key === "Escape") setRenaming(null);
                            }}
                            onBlur={() => commitRename(c.id)}
                            autoFocus
                            maxLength={80}
                            aria-label="عنوان المحادثة"
                            className="min-w-0 flex-1 bg-transparent px-1 text-[12.5px] outline-none"
                          />
                          <button
                            type="button"
                            aria-label="حفظ العنوان"
                            className="icon-btn icon-btn-sm"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => commitRename(c.id)}
                          >
                            <IconPencil className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              selectChat(c.id);
                              onCloseMobile();
                            }}
                            aria-current={active ? "page" : undefined}
                            className={cx(
                              "flex w-full items-center gap-2.5 rounded-xl py-2.5 pe-9 ps-2.5 text-start transition-colors",
                              active ? "bg-fg/[0.075]" : "hover:bg-fg/[0.045]",
                            )}
                          >
                            <span className={cx("grid h-6 w-6 shrink-0 place-items-center rounded-lg", meta.tile)}>
                              <ModeIcon mode={c.mode} className="h-3.5 w-3.5" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13px] font-medium leading-snug text-fg/90">
                                {c.title}
                              </span>
                            </span>
                            {c.pinned && <IconPin className="h-3.5 w-3.5 shrink-0 text-faint" />}
                          </button>

                          {menuFor !== c.id && (
                            <button
                              type="button"
                              aria-label={`خيارات المحادثة: ${c.title}`}
                              aria-haspopup="menu"
                              aria-expanded={false}
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={() => {
                                setRenaming(null);
                                setMenuFor(c.id);
                              }}
                              className="absolute end-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-muted opacity-100 transition hover:bg-fg/10 hover:text-fg desk:opacity-0 desk:group-hover:opacity-100 desk:group-focus-within:opacity-100 desk:focus-visible:opacity-100"
                            >
                              <IconMore className="h-4 w-4" />
                            </button>
                          )}

                          {menuFor === c.id && (
                            <div
                              role="menu"
                              aria-label="إجراءات المحادثة"
                              onPointerDown={(e) => e.stopPropagation()}
                              className="pop-in absolute bottom-auto end-1.5 top-[calc(100%-2px)] z-40 w-44 overflow-hidden rounded-xl border border-line bg-surface2 p-1 shadow-[0_24px_60px_-20px_rgba(0,0,0,.8)]"
                            >
                              <button
                                type="button"
                                role="menuitem"
                                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[12.5px] transition hover:bg-fg/[0.06]"
                                onClick={() => {
                                  setMenuFor(null);
                                  togglePin(c.id);
                                  showToast(c.pinned ? "أُلغي التثبيت" : "ثُبّتت المحادثة");
                                }}
                              >
                                <IconPin className="h-4 w-4 text-faint" />
                                {c.pinned ? "إلغاء التثبيت" : "تثبيت المحادثة"}
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[12.5px] transition hover:bg-fg/[0.06]"
                                onClick={() => startRename(c)}
                              >
                                <IconPencil className="h-4 w-4 text-faint" />
                                إعادة تسمية
                              </button>
                              <div className="my-1 h-px bg-line" />
                              <button
                                type="button"
                                role="menuitem"
                                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[12.5px] text-red-400 transition hover:bg-red-500/10"
                                onClick={() => {
                                  setMenuFor(null);
                                  setPendingDelete(c);
                                }}
                              >
                                <IconTrash className="h-4 w-4" />
                                حذف المحادثة
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ))}

        {total === 0 && !query && (
          <div className="mx-1 mt-4 rounded-2xl border border-dashed border-line px-4 py-6 text-center">
            <p className="text-[12.5px] font-medium text-muted">لا محادثات بعد</p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-faint">
              ابدأ بطلب مثل «خطّط لإطلاق ميزة جديدة» وستظهر محادثاتك هنا مرتّبة بحسب الوقت.
            </p>
          </div>
        )}
      </nav>

      {/* الأسفل: الأدوات والحساب */}
      <div className="mt-auto shrink-0 border-t border-line/70 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
        <SidebarRow
          icon={<IconGrid className="h-4 w-4" />}
          label="مكتبة المهارات"
          trailing={`${SKILLS.length} مهارة`}
          onClick={onOpenSkills}
        />
        <SidebarRow icon={<IconSettings className="h-4 w-4" />} label="الإعدادات" onClick={onOpenSettings} />
        <SidebarRow
          icon={<IconSparkles className="h-4 w-4" />}
          label="ما الجديد"
          trailing={`v${APP_VERSION}`}
          onClick={onOpenChangelog}
        />
        <SidebarRow
          icon={<IconExternal className="h-4 w-4" />}
          label="المعرض والتحميل"
          onClick={onOpenShowcase}
        />

        <div className="mt-2 flex items-center gap-2.5 rounded-2xl border border-line bg-surface/80 px-2.5 py-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-plan/75 to-accent text-[14px] font-bold text-[#170a04]">
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-semibold">{user?.name || "ضيف"}</p>
            <p className="truncate text-[10.5px] text-faint" dir="ltr" style={{ textAlign: "right" }}>
              {user?.email}
            </p>
          </div>
          <span className="chip shrink-0 border-line text-faint">
            {isNative() ? "أندرويد" : "ويب"}
          </span>
          <button
            type="button"
            className="icon-btn icon-btn-sm"
            aria-label="تسجيل الخروج"
            onClick={() => {
              signOut();
              onCloseMobile();
            }}
          >
            <IconLogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={!!pendingDelete}
        title="حذف المحادثة؟"
        desc={pendingDelete ? `سيُحذف «${pendingDelete.title}» وكل رسائله نهائيًا من هذا الجهاز.` : ""}
        confirmLabel="حذف"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            const title = pendingDelete.title;
            deleteChat(pendingDelete.id);
            showToast(`حُذفت «${title}»`);
          }
          setPendingDelete(null);
        }}
      />
    </div>
  );
}

function SidebarRow({
  icon,
  label,
  trailing,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  trailing?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-start text-[12.5px] font-medium text-muted transition-colors hover:bg-fg/[0.05] hover:text-fg"
    >
      <span className="text-faint">{icon}</span>
      <span className="flex-1">{label}</span>
      {trailing && <span className="shrink-0 text-[10.5px] font-normal text-faint">{trailing}</span>}
    </button>
  );
}
