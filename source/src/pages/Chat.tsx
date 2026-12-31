import { useEffect, useMemo, useRef, useState } from "react";
import Composer from "@/components/Composer";
import { Icon, Logo } from "@/components/Icons";
import MessageItem from "@/components/MessageItem";
import { ConfirmDialog, SettingsSheet, SkillsSheet } from "@/components/Sheets";
import Sidebar from "@/components/Sidebar";
import Welcome from "@/components/Welcome";
import { buildExtras, streamEngine, type EngineMessage } from "@/lib/engine";
import { uid, useApp } from "@/lib/store";
import type { Message, Mode } from "@/lib/types";

const EMPTY: Message[] = [];

function makeTitle(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 42 ? clean.slice(0, 40).trimEnd() + "…" : clean || "محادثة جديدة";
}

/**
 * الشاشة الرئيسية: محادثة بأسلوب ChatGPT — شريط جانبي للمحادثات،
 * مساحة محادثة مركزية، وصندوق كتابة يحمل زر «+» لاختيار الوضع.
 */
export default function Chat() {
  const {
    user,
    convs,
    activeId,
    settings,
    addMessage,
    patchMessage,
    removeMessage,
    createConversation,
    newChat,
    deleteConversation,
    updateSettings,
    toast,
  } = useApp();

  const active = useMemo(() => convs.find((c) => c.id === activeId) ?? null, [convs, activeId]);
  const messages = active?.messages ?? EMPTY;

  const [mode, setModeState] = useState<Mode>(settings.lastMode);
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<null | "skills" | "settings">(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window !== "undefined" && window.innerWidth >= 1024);
  const [navOpen, setNavOpen] = useState(false);
  const [jumpVisible, setJumpVisible] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const busyRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const showWelcome = !active || active.messages.length === 0;
  const lastMessage = messages[messages.length - 1];
  const lastSig = lastMessage
    ? `${lastMessage.content.length}:${lastMessage.artifact ? lastMessage.artifact.kind : ""}:${lastMessage.suggestions?.length ?? 0}`
    : "";

  function scrollToBottom(smooth = false) {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }

  function setMode(next: Mode) {
    setModeState(next);
    updateSettings({ lastMode: next });
  }

  // التمرير التلقائي أثناء استقبال الردود
  useEffect(() => {
    if (stickRef.current) {
      const el = scrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length, lastSig, activeId]);

  // إعادة الضبط عند الانتقال بين المحادثات
  useEffect(() => {
    stickRef.current = true;
    setJumpVisible(false);
    const id = window.requestAnimationFrame(() => scrollToBottom(false));
    return () => window.cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  // قفل تمرير الصفحة أثناء فتح درج المحادثات على الهاتف
  useEffect(() => {
    document.body.style.overflow = navOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [navOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function handleScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    stickRef.current = atBottom;
    setJumpVisible(!atBottom);
  }

  function jumpToLatest() {
    stickRef.current = true;
    setJumpVisible(false);
    scrollToBottom(true);
  }

  async function runAssistant(convId: string, history: EngineMessage[], useMode: Mode) {
    if (busyRef.current) return;
    busyRef.current = true;
    setStreaming(true);
    stickRef.current = true;

    const controller = new AbortController();
    abortRef.current = controller;
    const assistantId = uid();
    setStreamingId(assistantId);
    addMessage(convId, { id: assistantId, role: "assistant", content: "", mode: useMode, createdAt: Date.now() });

    let acc = "";
    const serverUrl = settings.serverUrl.trim();
    const input = {
      messages: history,
      mode: useMode,
      skills: settings.skills,
      serverUrl: serverUrl || undefined,
      userName: user?.name,
    };

    try {
      for await (const chunk of streamEngine(input, controller.signal)) {
        acc += chunk;
        patchMessage(convId, assistantId, { content: acc });
      }
      if (serverUrl) {
        patchMessage(convId, assistantId, { content: acc });
      } else {
        const extras = buildExtras(input);
        patchMessage(convId, assistantId, { content: acc, artifact: extras.artifact, suggestions: extras.suggestions });
      }
    } catch (error) {
      const aborted = controller.signal.aborted || (error instanceof Error && error.name === "AbortError");
      if (aborted) {
        if (acc.trim()) patchMessage(convId, assistantId, { content: acc });
        else removeMessage(convId, assistantId);
      } else {
        const detail = error instanceof Error && error.message ? error.message : "حدث خطأ غير متوقع.";
        patchMessage(convId, assistantId, {
          content: acc
            ? `${acc}\n\n> ${detail}`
            : `**تعذّر إكمال الرد.** ${detail}\n\nتحقّق من عنوان خدمة سيريان في الإعدادات، أو أزل العنوان لاستخدام المحرك المدمج.`,
        });
      }
    } finally {
      busyRef.current = false;
      abortRef.current = null;
      setStreaming(false);
      setStreamingId(null);
    }
  }

  async function send(raw?: string, forcedMode?: Mode) {
    const text = (raw ?? draft).trim();
    if (!text || busyRef.current) return;

    const useMode = forcedMode ?? mode;
    if (forcedMode && forcedMode !== mode) setMode(forcedMode);
    setDraft("");
    stickRef.current = true;

    const now = Date.now();
    const userMsg: Message = { id: uid(), role: "user", content: text, createdAt: now };
    let convId: string;
    let history: EngineMessage[];

    if (active) {
      convId = active.id;
      addMessage(convId, userMsg);
      history = [
        ...active.messages.map((m) => ({ role: m.role, content: m.content })),
        { role: "user" as const, content: text },
      ];
    } else {
      convId = uid();
      createConversation({
        id: convId,
        title: makeTitle(text),
        createdAt: now,
        updatedAt: now,
        mode: useMode,
        messages: [userMsg],
      });
      history = [{ role: "user" as const, content: text }];
    }

    await runAssistant(convId, history, useMode);
  }

  async function regenerate() {
    if (!active || busyRef.current) return;
    const list = active.messages;
    let index = -1;
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].role === "assistant") {
        index = i;
        break;
      }
    }
    if (index < 0) return;
    const target = list[index];
    const before = list.slice(0, index);
    if (!before.some((m) => m.role === "user")) return;
    removeMessage(active.id, target.id);
    await runAssistant(
      active.id,
      before.map((m) => ({ role: m.role, content: m.content })),
      target.mode ?? active.mode,
    );
  }

  function stop() {
    abortRef.current?.abort();
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast("تم نسخ الرد");
    } catch {
      toast("تعذّر النسخ من المتصفح");
    }
  }

  function confirmDelete() {
    if (!deleteId) return;
    const id = deleteId;
    setDeleteId(null);
    deleteConversation(id);
    toast("حُذفت المحادثة");
  }

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-bg text-ink" data-testid="app-shell">
      {/* الشريط الجانبي — سطح المكتب */}
      {sidebarOpen ? (
        <aside className="hidden shrink-0 border-e border-line bg-sidebar lg:block lg:w-[292px]">
          <Sidebar
            collapseIcon="panel"
            collapseLabel="إخفاء القائمة"
            onCollapse={() => setSidebarOpen(false)}
            onOpenSkills={() => setSheet("skills")}
            onOpenSettings={() => setSheet("settings")}
            onDelete={(id) => setDeleteId(id)}
          />
        </aside>
      ) : null}

      {/* الشريط الجانبي — الهاتف (درج منزلق) */}
      <div className={`fixed inset-0 z-50 lg:hidden ${navOpen ? "" : "pointer-events-none"}`} aria-hidden={!navOpen}>
        <div
          onClick={() => setNavOpen(false)}
          className={`absolute inset-0 bg-black/50 backdrop-blur-[1px] transition-opacity duration-200 ${
            navOpen ? "opacity-100" : "opacity-0"
          }`}
        />
        <div
          className="absolute inset-y-0 start-0 w-[86%] max-w-[320px] shadow-2xl transition-transform duration-300 ease-out"
          style={{ transform: navOpen ? "translateX(0)" : "translateX(100%)" }}
        >
          <Sidebar
            collapseIcon="x"
            collapseLabel="إغلاق القائمة"
            onCollapse={() => setNavOpen(false)}
            onNavigate={() => setNavOpen(false)}
            onOpenSkills={() => {
              setNavOpen(false);
              setSheet("skills");
            }}
            onOpenSettings={() => {
              setNavOpen(false);
              setSheet("settings");
            }}
            onDelete={(id) => setDeleteId(id)}
          />
        </div>
      </div>

      <main className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        {/* رأس الصفحة على الهاتف */}
        <header className="flex h-14 shrink-0 items-center gap-2 px-2 lg:hidden">
          <button
            type="button"
            data-testid="open-sidebar"
            onClick={() => setNavOpen(true)}
            className="icon-btn"
            aria-label="فتح قائمة المحادثات"
          >
            <Icon name="panel" />
          </button>
          <Logo className="h-7 w-7" rounded="rounded-[9px]" />
          <div className="min-w-0 flex-1 truncate px-1 text-[13.5px] font-medium">
            {active ? active.title : "سيريان"}
          </div>
          <button
            type="button"
            onClick={() => {
              stickRef.current = true;
              newChat();
            }}
            className="icon-btn"
            aria-label="محادثة جديدة"
          >
            <Icon name="edit" />
          </button>
        </header>

        {/* رأس مصغّر على سطح المكتب عند إخفاء الشريط الجانبي */}
        {!sidebarOpen ? (
          <div className="hidden h-14 shrink-0 items-center gap-2 px-4 lg:flex">
            <button
              type="button"
              data-testid="open-sidebar-desktop"
              onClick={() => setSidebarOpen(true)}
              className="icon-btn"
              aria-label="إظهار الشريط الجانبي"
            >
              <Icon name="panel" />
            </button>
            <span className="truncate text-[13px] text-muted">{active ? active.title : "محادثة جديدة"}</span>
          </div>
        ) : null}

        {/* مساحة المحادثة */}
        {showWelcome ? (
          <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto" data-testid="chat-scroll">
            <Welcome name={user?.name} onPrompt={(prompt, promptMode) => void send(prompt, promptMode)} />
          </div>
        ) : (
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
            data-testid="chat-scroll"
          >
            <div className="mx-auto flex w-full max-w-[760px] flex-col gap-7 px-4 pb-8 pt-4 sm:px-6 sm:pt-6">
              {messages.map((msg, index) => (
                <MessageItem
                  key={msg.id}
                  msg={msg}
                  isLast={index === messages.length - 1}
                  streaming={streamingId === msg.id}
                  onCopy={(text) => void copy(text)}
                  onRegenerate={() => void regenerate()}
                  onSuggestion={(text) => void send(text)}
                />
              ))}
            </div>
          </div>
        )}

        {/* زر العودة إلى آخر الرسائل + صندوق الكتابة */}
        <div className="relative shrink-0">
          {jumpVisible && !showWelcome ? (
            <button
              type="button"
              onClick={jumpToLatest}
              aria-label="الانتقال إلى آخر الرسائل"
              className="absolute left-1/2 top-0 z-10 grid h-9 w-9 -translate-x-1/2 -translate-y-[130%] place-items-center rounded-full border border-line bg-surface text-ink shadow-lg transition-colors hover:bg-surface2"
            >
              <Icon name="arrowDown" />
            </button>
          ) : null}
          <Composer
            mode={mode}
            onModeChange={setMode}
            value={draft}
            onChange={setDraft}
            onSend={() => void send()}
            onStop={stop}
            streaming={streaming}
          />
        </div>
      </main>

      {sheet === "skills" ? <SkillsSheet onClose={() => setSheet(null)} /> : null}
      {sheet === "settings" ? (
        <SettingsSheet onClose={() => setSheet(null)} onOpenSkills={() => setSheet("skills")} />
      ) : null}
      {deleteId ? (
        <ConfirmDialog
          title="حذف المحادثة؟"
          message="سيُحذف سجلّ هذه المحادثة من جهازك نهائيًا، ولا يمكن استعادته."
          confirmLabel="حذف"
          danger
          onConfirm={confirmDelete}
          onCancel={() => setDeleteId(null)}
        />
      ) : null}
    </div>
  );
}
