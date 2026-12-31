import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Mode, PlanArtifact } from "../lib/types";
import { useSiryan } from "../lib/store";
import { SEED_AGENT_ID, SEED_PHONE_ID, SEED_PLAN_ID } from "../lib/seeds";
import { Sidebar } from "../components/Sidebar";
import { Composer } from "../components/Composer";
import { MessageItem } from "../components/Messages";
import { ChangelogSheet, SettingsSheet, SkillsSheet, Toast, UpdateBanner } from "../components/Sheets";
import {
  IconAgent,
  IconArrowDown,
  IconFileText,
  IconListChecks,
  IconPanel,
  IconPhone,
  IconPlus,
  Logo,
  MODE_META,
} from "../components/Icons";

const cx = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");

type DemoSheet = null | "skills" | "settings" | "changelog";

export default function Chat({ demo }: { demo: string | null }) {
  const {
    state,
    activeConversation: conv,
    newChat,
    selectChat,
    setMode,
    sendMessage,
    stopStreaming,
    regenerate,
    editAndResend,
    executeDevice,
    cancelDevice,
    setSettings,
    showToast,
  } = useSiryan();

  const messages = useMemo(() => conv?.messages || [], [conv]);
  const streaming = messages.some((m) => m.status === "streaming");
  const mode = state.mode;
  const collapsed = state.settings.sidebarCollapsed;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sheet, setSheet] = useState<DemoSheet>(null);
  const [forceMenu, setForceMenu] = useState(false);
  const [showJump, setShowJump] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);

  const last = messages[messages.length - 1];
  const lastLen = last ? (last.text?.length || 0) + (last.artifacts?.length || 0) : 0;

  /* ــــ عرض توضيحي للقطات: #/?demo=… ــــ */
  useEffect(() => {
    if (!demo) return;
    stickRef.current = false;
    setDrawerOpen(false);
    setSheet(null);
    setForceMenu(false);
    switch (demo) {
      case "new":
      case "welcome":
        newChat();
        break;
      case "plan":
      case "chat":
        selectChat(SEED_PLAN_ID);
        break;
      case "agent":
        selectChat(SEED_AGENT_ID);
        break;
      case "phone":
      case "device":
        selectChat(SEED_PHONE_ID);
        break;
      case "modes":
      case "menu":
        selectChat(SEED_AGENT_ID);
        setForceMenu(true);
        break;
      case "sidebar":
        selectChat(SEED_PLAN_ID);
        setDrawerOpen(true);
        break;
      case "skills":
        selectChat(SEED_PLAN_ID);
        setSheet("skills");
        break;
      case "settings":
        selectChat(SEED_PLAN_ID);
        setSheet("settings");
        break;
      case "changelog":
        selectChat(SEED_PLAN_ID);
        setSheet("changelog");
        break;
      default:
        break;
    }
  }, [demo, newChat, selectChat]);

  /* ــــ التمرير التلقائي ــــ */
  useEffect(() => {
    if (!stickRef.current) return;
    const id = requestAnimationFrame(() => {
      bottomRef.current?.scrollIntoView({ block: "end" });
    });
    return () => cancelAnimationFrame(id);
  }, [messages.length, lastLen, conv?.id]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = Math.abs(el.scrollTop) + el.clientHeight >= el.scrollHeight - 140;
    stickRef.current = nearBottom;
    if (nearBottom) setShowJump(false);
    else if (messages.length > 2) setShowJump(true);
  };

  const jumpToEnd = () => {
    stickRef.current = true;
    setShowJump(false);
    bottomRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  };

  /* ــــ أفعال المحادثة ــــ */
  const handleSend = useCallback(
    (text: string, attachment?: Parameters<typeof sendMessage>[1]) => {
      stickRef.current = true;
      sendMessage(text, attachment);
    },
    [sendMessage],
  );

  const handlePick = useCallback(
    (s: { text: string; mode: Mode }) => {
      stickRef.current = true;
      setMode(s.mode);
      sendMessage(s.text, undefined, s.mode);
    },
    [sendMessage, setMode],
  );

  const handleStartPlan = useCallback(
    (plan: PlanArtifact) => {
      stickRef.current = true;
      setMode("agent");
      sendMessage(`ابدأ تنفيذ الخطة: ${plan.title}`, undefined, "agent");
    },
    [sendMessage, setMode],
  );

  const handleEdit = useCallback(
    (id: string, text: string) => {
      stickRef.current = true;
      editAndResend(id, text);
    },
    [editAndResend],
  );

  const handleRegenerate = useCallback(() => {
    stickRef.current = true;
    regenerate();
  }, [regenerate]);

  const toggleSidebar = () => {
    if (window.matchMedia("(min-width: 64rem)").matches) {
      setSettings({ sidebarCollapsed: !collapsed });
    } else {
      setDrawerOpen(true);
    }
  };

  const headerBtnLabel = collapsed ? "إظهار الشريط الجانبي" : "القائمة والمحادثات";

  return (
    <div className="app-aura flex h-[100dvh] w-full overflow-hidden">
      <Sidebar
        mobileOpen={drawerOpen}
        onCloseMobile={() => setDrawerOpen(false)}
        onOpenSkills={() => {
          setDrawerOpen(false);
          setSheet("skills");
        }}
        onOpenSettings={() => {
          setDrawerOpen(false);
          setSheet("settings");
        }}
        onOpenChangelog={() => {
          setDrawerOpen(false);
          setSheet("changelog");
        }}
        onOpenShowcase={() => {
          setDrawerOpen(false);
          window.location.hash = "#/showcase";
        }}
      />

      <main className="relative flex h-full min-w-0 flex-1 flex-col">
        {/* الترويسة */}
        <header
          className="relative z-20 flex shrink-0 items-center gap-1.5 px-2.5 pb-1 desk:px-4"
          style={{
            paddingTop: "max(0.5rem, env(safe-area-inset-top))",
            minHeight: "calc(3.25rem + env(safe-area-inset-top))",
          }}
        >
          <button
            type="button"
            className="icon-btn"
            aria-label={headerBtnLabel}
            onClick={toggleSidebar}
          >
            <IconPanel className="h-[19px] w-[19px]" />
          </button>

          <div className="min-w-0 flex-1 px-1">
            <h1 className="truncate text-[13.5px] font-semibold leading-tight text-fg/95">
              {conv ? conv.title : "محادثة جديدة"}
            </h1>
            <p className="mt-0.5 truncate text-[10.5px] leading-tight text-faint">
              {conv ? `وضع ${MODE_META[conv.mode].label} · ${messages.length} رسالة` : "سِريان · مساعدك الذكي"}
            </p>
          </div>

          {conv && (
            <button
              type="button"
              className="icon-btn"
              aria-label="محادثة جديدة"
              title="محادثة جديدة"
              onClick={() => {
                stickRef.current = true;
                newChat();
              }}
            >
              <span className="grid h-7 w-7 place-items-center rounded-full border border-line bg-surface text-fg/90">
                <IconPlus className="h-4 w-4" />
              </span>
            </button>
          )}
        </header>

        {/* الرسائل */}
        <div
          ref={scrollRef}
          onScroll={onScroll}
          className="chat-scroll relative min-h-0 flex-1 overflow-y-auto"
          aria-label="المحادثة"
        >
          {!conv || messages.length === 0 ? (
            <Welcome
              name={state.user?.name || ""}
              skillsCount={state.installed.length}
              onPick={handlePick}
            />
          ) : (
            <div className="mx-auto flex w-full max-w-[760px] flex-col gap-6 px-4 pb-8 pt-2 desk:gap-7 desk:px-6 desk:pt-5">
              {messages.map((m, i) => (
                <MessageItem
                  key={m.id}
                  message={m}
                  isLast={i === messages.length - 1 && m.role === "assistant"}
                  onRegenerate={handleRegenerate}
                  onEdit={handleEdit}
                  onExecute={executeDevice}
                  onCancel={cancelDevice}
                  onStartPlan={handleStartPlan}
                />
              ))}
              <div ref={bottomRef} aria-hidden="true" className="h-px w-full shrink-0" />
            </div>
          )}
        </div>

        {/* زرّ العودة لآخر رسالة */}
        {showJump && (
          <button
            type="button"
            className="absolute bottom-[8.5rem] left-1/2 z-20 grid h-9 w-9 -translate-x-1/2 place-items-center rounded-full border border-line bg-surface2/95 text-muted shadow-[0_14px_36px_-14px_rgba(0,0,0,.7)] backdrop-blur transition hover:text-fg active:scale-95"
            aria-label="الانتقال إلى آخر رسالة"
            onClick={jumpToEnd}
          >
            <IconArrowDown className="h-4 w-4" />
          </button>
        )}

        {/* صندوق الكتابة */}
        <div className="relative z-10 shrink-0 bg-gradient-to-t from-bg via-bg/95 to-transparent pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
          <UpdateBanner />
          <Composer
            mode={mode}
            onModeChange={setMode}
            onSend={handleSend}
            onStop={stopStreaming}
            streaming={streaming}
            onToast={showToast}
            forceMenuOpen={forceMenu}
          />
          <p className="mx-auto mt-2 max-w-[760px] px-6 text-center text-[10px] leading-relaxed text-faint">
            سِريان قد يخطئ — تحقّق من المعلومات المهمة. المحادثات محفوظة على جهازك فقط.
          </p>
        </div>
      </main>

      {/* اللوحات */}
      <SkillsSheet open={sheet === "skills"} onClose={() => setSheet(null)} />
      <SettingsSheet open={sheet === "settings"} onClose={() => setSheet(null)} />
      <ChangelogSheet open={sheet === "changelog"} onClose={() => setSheet(null)} />
      <Toast />
    </div>
  );
}

/* ───────────────────────── شاشة البداية ───────────────────────── */
function Welcome({
  name,
  skillsCount,
  onPick,
}: {
  name: string;
  skillsCount: number;
  onPick: (s: { text: string; mode: Mode }) => void;
}) {
  const suggestions: { text: string; mode: Mode; Icon: typeof IconAgent; hint: string }[] = [
    { text: "خطّط لإطلاق ميزة جديدة في تطبيقي", mode: "plan", Icon: IconListChecks, hint: "تخطيط" },
    { text: "اكتب لي دالة Python لتنظيف ملف CSV", mode: "agent", Icon: IconAgent, hint: "وكيل" },
    { text: "افتح الكاميرا وأخبرني عن بطارية هاتفي", mode: "phone", Icon: IconPhone, hint: "هاتف" },
    { text: "لخّص لي تقريرًا طويلًا في خمس نقاط", mode: "agent", Icon: IconFileText, hint: "وكيل" },
  ];

  const hour = new Date().getHours();
  const greeting = hour < 5 ? "طاب ليلك" : hour < 12 ? "صباح الخير" : hour < 17 ? "طاب نهارك" : "مساء الخير";
  const firstName = name.trim().split(/\s+/)[0] || "";

  return (
    <div className="mx-auto flex min-h-full w-full max-w-[760px] flex-col items-center justify-center px-4 py-8 text-center desk:px-6">
      <div className="fade-up flex flex-col items-center">
        <Logo size={54} className="mb-5" />
        <h2 className="text-[23px] font-bold leading-snug desk:text-[28px]">
          {greeting}
          {firstName ? `، ${firstName}` : ""}
        </h2>
        <p className="mt-2.5 max-w-[27rem] text-[13px] leading-[1.9] text-muted">
          محادثة واحدة لكل شيء: خطّط، نفّذ، أو تحكّم بهاتفك. اختر الوضع من زر
          <span className="mx-1 inline-flex h-5 w-5 translate-y-[5px] items-center justify-center rounded-full border border-line bg-surface align-middle text-fg">
            <IconPlus className="h-3 w-3" />
          </span>
          بجانب صندوق الرسالة.
        </p>
      </div>

      <div className="mt-7 grid w-full grid-cols-1 gap-2.5 desk:grid-cols-2">
        {suggestions.map((s, i) => (
          <button
            key={s.text}
            type="button"
            onClick={() => onPick({ text: s.text, mode: s.mode })}
            className="fade-up group flex items-center gap-3 rounded-2xl border border-line bg-surface/70 px-3.5 py-3 text-start transition hover:border-accent/35 hover:bg-surface2 active:scale-[.99]"
            style={{ animationDelay: `${60 + i * 50}ms` }}
          >
            <span className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-xl", MODE_META[s.mode].tile)}>
              <s.Icon className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0 flex-1 text-[12.5px] font-medium leading-relaxed text-fg/90">{s.text}</span>
            <span className="chip hidden shrink-0 border-line text-faint desk:inline-flex">{s.hint}</span>
          </button>
        ))}
      </div>

      <p className="mt-6 text-[11px] leading-relaxed text-faint">
        {skillsCount > 0 ? `${skillsCount} مهارة مثبّتة ستُستخدم في ردودك` : "ثبّت مهارات من الشريط الجانبي لتوجيه الأسلوب والجودة"}
        {" · "}
        بلا مفاتيح API على جهازك
      </p>
    </div>
  );
}
