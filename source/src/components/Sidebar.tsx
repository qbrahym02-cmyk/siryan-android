import { useMemo, useState } from "react";
import { SKILLS } from "@/lib/skills";
import { useApp } from "@/lib/store";
import type { Conversation } from "@/lib/types";
import { APP_VERSION } from "@/lib/update";
import { Icon, Logo, type IconName } from "./Icons";

interface SidebarProps {
  onCollapse?: () => void;
  collapseIcon?: IconName;
  collapseLabel?: string;
  onNavigate?: () => void;
  onOpenSkills: () => void;
  onOpenSettings: () => void;
  onDelete: (id: string) => void;
}

const DAY = 86_400_000;

function groupConversations(convs: Conversation[]) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const t0 = start.getTime();
  const groups = [
    { label: "اليوم", items: [] as Conversation[] },
    { label: "أمس", items: [] as Conversation[] },
    { label: "آخر 7 أيام", items: [] as Conversation[] },
    { label: "أقدم", items: [] as Conversation[] },
  ];
  for (const conv of [...convs].sort((a, b) => b.updatedAt - a.updatedAt)) {
    if (conv.updatedAt >= t0) groups[0].items.push(conv);
    else if (conv.updatedAt >= t0 - DAY) groups[1].items.push(conv);
    else if (conv.updatedAt >= t0 - 7 * DAY) groups[2].items.push(conv);
    else groups[3].items.push(conv);
  }
  return groups.filter((group) => group.items.length > 0);
}

function ConversationRow({
  conv,
  active,
  onSelect,
  onRename,
  onDelete,
}: {
  conv: Conversation;
  active: boolean;
  onSelect: () => void;
  onRename: (title: string) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(conv.title);

  function commit() {
    const next = title.trim();
    if (next && next !== conv.title) onRename(next);
    else setTitle(conv.title);
    setEditing(false);
  }

  if (editing) {
    return (
      <div className="px-1.5 py-0.5">
        <input
          autoFocus
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commit();
            }
            if (event.key === "Escape") {
              setTitle(conv.title);
              setEditing(false);
            }
          }}
          aria-label="عنوان المحادثة"
          className="w-full rounded-xl border border-accent/50 bg-surface px-2.5 py-1.5 text-[12.5px] outline-none"
        />
      </div>
    );
  }

  return (
    <div
      className={`conv-item flex items-center gap-0.5 rounded-xl border px-1.5 transition-colors ${
        active ? "border-line/80 bg-surface" : "border-transparent hover:bg-surface/60"
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        title={conv.title}
        className={`min-w-0 flex-1 truncate py-2 text-start text-[13px] ${active ? "font-medium text-ink" : "text-ink/85"}`}
      >
        {conv.title}
      </button>
      <span className="conv-actions flex shrink-0 items-center">
        <button
          type="button"
          className="icon-btn-sm"
          aria-label={`إعادة تسمية ${conv.title}`}
          title="إعادة تسمية"
          onClick={() => {
            setTitle(conv.title);
            setEditing(true);
          }}
        >
          <Icon name="edit" className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          className="icon-btn-sm"
          aria-label={`حذف ${conv.title}`}
          title="حذف"
          onClick={onDelete}
        >
          <Icon name="trash" className="h-3.5 w-3.5" />
        </button>
      </span>
    </div>
  );
}

/** الشريط الجانبي: المحادثات، البحث، المهارات، الحساب — بأسلوب هادئ يشبه ChatGPT. */
export default function Sidebar({
  onCollapse,
  collapseIcon = "panel",
  collapseLabel = "إخفاء القائمة",
  onNavigate,
  onOpenSkills,
  onOpenSettings,
  onDelete,
}: SidebarProps) {
  const { convs, activeId, setActive, newChat, renameConversation, settings, user } = useApp();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return convs;
    return convs.filter((c) => c.title.includes(q) || c.messages.some((m) => m.content.includes(q)));
  }, [convs, query]);

  const groups = useMemo(() => groupConversations(filtered), [filtered]);
  const initial = (user?.name ?? "ض").trim().charAt(0) || "ض";

  return (
    <div className="flex h-full w-full flex-col bg-sidebar" data-testid="sidebar">
      {/* الهوية */}
      <div className="flex items-center gap-2.5 px-4 pb-1 pt-4">
        <Logo className="h-8 w-8" rounded="rounded-[10px]" />
        <div className="min-w-0 leading-tight">
          <div className="text-[15px] font-semibold tracking-tight">سيريان</div>
          <div className="text-[10.5px] text-muted" dir="ltr" style={{ textAlign: "right" }}>
            SIRYAN · {APP_VERSION}
          </div>
        </div>
        <div className="flex-1" />
        {onCollapse ? (
          <button type="button" onClick={onCollapse} className="icon-btn" aria-label={collapseLabel} title={collapseLabel}>
            <Icon name={collapseIcon} />
          </button>
        ) : null}
      </div>

      {/* محادثة جديدة + بحث */}
      <div className="space-y-2 px-3 pb-1 pt-2">
        <button
          type="button"
          data-testid="new-chat"
          onClick={() => {
            newChat();
            onNavigate?.();
          }}
          className="btn btn-primary w-full justify-start rounded-2xl px-4 py-2.5 text-[13.5px]"
        >
          <Icon name="plus" className="h-[17px] w-[17px]" />
          محادثة جديدة
        </button>
        <div className="relative">
          <Icon name="search" className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ابحث في المحادثات"
            aria-label="بحث في المحادثات"
            className="w-full rounded-xl border border-line/80 bg-surface/60 py-2 pe-3 ps-9 text-[12.5px] outline-none transition-colors placeholder:text-muted focus:border-accent/50 focus:bg-surface"
          />
        </div>
      </div>

      {/* قائمة المحادثات */}
      <nav className="mt-1 min-h-0 flex-1 overflow-y-auto px-2 pb-2" aria-label="المحادثات">
        {groups.length === 0 ? (
          <div className="mx-2 mt-5 rounded-2xl border border-dashed border-line px-4 py-6 text-center">
            <div className="text-[12.5px] font-medium">{query.trim() ? "لا نتائج مطابقة" : "لا محادثات بعد"}</div>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              {query.trim() ? "جرّب كلمة أخرى أو ابدأ محادثة جديدة." : "ابدأ محادثة وسيظهر عنوانها هنا تلقائيًا."}
            </p>
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.label}>
              <div className="px-3 pb-1 pt-3 text-[10.5px] font-medium text-muted">{group.label}</div>
              <div className="space-y-0.5">
                {group.items.map((conv) => (
                  <ConversationRow
                    key={conv.id}
                    conv={conv}
                    active={conv.id === activeId}
                    onSelect={() => {
                      setActive(conv.id);
                      onNavigate?.();
                    }}
                    onRename={(title) => renameConversation(conv.id, title)}
                    onDelete={() => onDelete(conv.id)}
                  />
                ))}
              </div>
            </div>
          ))
        )}
      </nav>

      {/* المكتبة، المعرض، الحساب */}
      <div className="space-y-2 border-t border-line/70 px-3 pb-3 pt-3">
        <button
          type="button"
          data-testid="open-skills"
          onClick={onOpenSkills}
          className="flex w-full items-center gap-2.5 rounded-2xl border border-line/70 bg-surface/60 px-2.5 py-2 text-start transition-colors hover:border-accent/40 hover:bg-surface"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
            <Icon name="bolt" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-medium">مهارات سيريان</span>
            <span className="block truncate text-[11px] text-muted">
              {settings.skills.length} مفعّلة من {SKILLS.length}
            </span>
          </span>
          <Icon name="chevronLeft" className="h-4 w-4 shrink-0 text-muted" />
        </button>

        <a
          href="#/showcase"
          className="flex items-center gap-2.5 rounded-2xl px-2.5 py-2 text-[12.5px] text-muted transition-colors hover:bg-surface/60 hover:text-ink"
        >
          <Icon name="gallery" className="h-[17px] w-[17px]" />
          <span className="flex-1">معرض الواجهة والتنزيلات</span>
          <Icon name="external" className="h-3.5 w-3.5" />
        </a>

        <div className="flex items-center gap-2.5 rounded-2xl border border-line/70 bg-surface/60 px-2.5 py-2">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[linear-gradient(140deg,#0f7a6b,#e0b45c)] text-[13px] font-semibold text-white">
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium">{user?.name ?? "ضيف"}</div>
            <div className="truncate text-[11px] text-muted">{user?.guest ? "وضع الضيوف" : user?.email || "—"}</div>
          </div>
          <button type="button" onClick={onOpenSettings} className="icon-btn -me-1" aria-label="الإعدادات" title="الإعدادات">
            <Icon name="sliders" />
          </button>
        </div>
      </div>
    </div>
  );
}
