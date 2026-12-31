import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  Artifact,
  Attachment,
  Conversation,
  DeviceAction,
  DeviceSnapshot,
  Message,
  Mode,
  Settings,
  ToastMsg,
  UpdateInfo,
  User,
} from "./types";
import {
  APP_VERSION,
  DEFAULT_APK_URL,
  applyFont,
  applyTheme,
  fetchRemoteVersion,
  getDeviceInfo,
  haptic,
  isNative,
  isNewerVersion,
  openExternal,
  performAction,
} from "./platform";
import { runEngine, type EngineHistoryItem } from "./engine";
import { SKILLS, type SkillMeta } from "../data/skills";
import { seedConversations } from "./seeds";

const KEY = "siryan.v3.state";
const MAX_ATTACHMENT_TEXT = 8000;

const uid = (): string => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);

const DEFAULT_SETTINGS: Settings = { theme: "dark", font: "md", haptics: true, sidebarCollapsed: false };

interface Persisted {
  user: User | null;
  conversations: Conversation[];
  activeId: string | null;
  mode: Mode;
  settings: Settings;
  installed: string[];
  dismissedUpdate: string | null;
}

interface State extends Persisted {
  device: DeviceSnapshot | null;
  update: UpdateInfo | null;
  toast: ToastMsg | null;
}

const SKILL_MAP: Map<string, SkillMeta> = new Map(SKILLS.map((s) => [s.id, s]));

function loadPersisted(): Persisted {
  const base: Persisted = {
    user: null,
    conversations: [],
    activeId: null,
    mode: "agent",
    settings: DEFAULT_SETTINGS,
    installed: [],
    dismissedUpdate: null,
  };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const p = JSON.parse(raw);
    return {
      user: p.user && typeof p.user.name === "string" ? (p.user as User) : null,
      conversations: Array.isArray(p.conversations) ? (p.conversations as Conversation[]) : [],
      activeId: typeof p.activeId === "string" ? p.activeId : null,
      mode: p.mode === "plan" || p.mode === "phone" || p.mode === "agent" ? p.mode : "agent",
      settings: { ...DEFAULT_SETTINGS, ...(p.settings || {}) },
      installed: Array.isArray(p.installed) ? p.installed.filter((x: unknown) => typeof x === "string") : [],
      dismissedUpdate: typeof p.dismissedUpdate === "string" ? p.dismissedUpdate : null,
    };
  } catch {
    return base;
  }
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function deriveTitle(text: string, attachment?: Attachment): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return attachment?.name ? `ملف: ${attachment.name}` : "محادثة جديدة";
  const words = clean.split(" ").slice(0, 6);
  return words.join(" ").slice(0, 44).trim() + (clean.split(" ").length > 6 ? "…" : "");
}

function bumpMinor(version: string): string {
  const [maj, min] = version.split(".").map((x) => parseInt(x, 10) || 0);
  return `${maj}.${min + 1}.0`;
}

interface SiryanContextValue {
  state: State;
  activeConversation: Conversation | null;
  installedSkills: SkillMeta[];
  updateAvailable: UpdateInfo | null;
  signIn: (name: string, email: string) => void;
  signOut: () => void;
  newChat: () => void;
  selectChat: (id: string) => void;
  deleteChat: (id: string) => void;
  renameChat: (id: string, title: string) => void;
  togglePin: (id: string) => void;
  setMode: (mode: Mode) => void;
  sendMessage: (text: string, attachment?: Attachment, modeOverride?: Mode) => void;
  stopStreaming: () => void;
  regenerate: () => void;
  editAndResend: (userMsgId: string, newText: string) => void;
  executeDevice: (msgId: string, artifactIndex: number) => void;
  cancelDevice: (msgId: string, artifactIndex: number) => void;
  toggleSkill: (id: string) => void;
  setSettings: (patch: Partial<Settings>) => void;
  showToast: (text: string) => void;
  checkUpdate: (announce?: boolean) => Promise<void>;
  simulateUpdate: () => void;
  dismissUpdate: () => void;
  installUpdate: () => void;
  openLink: (url: string) => void;
}

const SiryanContext = createContext<SiryanContextValue | null>(null);

export function SiryanProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => ({
    ...loadPersisted(),
    device: null,
    update: null,
    toast: null,
  }));
  const stateRef = useRef(state);
  stateRef.current = state;
  const streamRef = useRef<{ controller: AbortController; convId: string; msgId: string } | null>(null);

  /* ــــ حفظ محلي مع تأخير قصير (لا نكتب أثناء تدفّق الردود) ــــ */
  useEffect(() => {
    const persisted: Persisted = {
      user: state.user,
      conversations: state.conversations,
      activeId: state.activeId,
      mode: state.mode,
      settings: state.settings,
      installed: state.installed,
      dismissedUpdate: state.dismissedUpdate,
    };
    const t = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(persisted));
      } catch {
        /* التخزين ممتلئ أو ممنوع */
      }
    }, 320);
    return () => clearTimeout(t);
  }, [state.user, state.conversations, state.activeId, state.mode, state.settings, state.installed, state.dismissedUpdate]);

  /* ــــ المظهر والخط ــــ */
  useEffect(() => {
    applyTheme(state.settings.theme);
    applyFont(state.settings.font);
    if (state.settings.theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => applyTheme("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [state.settings.theme, state.settings.font]);

  /* ــــ معلومات الجهاز + فحص التحديث ــــ */
  useEffect(() => {
    let alive = true;
    getDeviceInfo().then((d) => {
      if (alive) setState((s) => ({ ...s, device: d }));
    });
    return () => {
      alive = false;
    };
  }, []);

  /* ــــ اختفاء الإشعار ــــ */
  useEffect(() => {
    const t = state.toast;
    if (!t) return;
    const id = setTimeout(() => {
      setState((s) => (s.toast && s.toast.id === t.id ? { ...s, toast: null } : s));
    }, 2800);
    return () => clearTimeout(id);
  }, [state.toast]);

  /* ــــ مساعدات تحديث المحادثات ــــ */
  const patchConv = useCallback((convId: string, fn: (c: Conversation) => Conversation) => {
    setState((s) => ({ ...s, conversations: s.conversations.map((c) => (c.id === convId ? fn(c) : c)) }));
  }, []);

  const patchMsg = useCallback(
    (convId: string, msgId: string, fn: (m: Message) => Message) => {
      patchConv(convId, (c) => ({ ...c, messages: c.messages.map((m) => (m.id === msgId ? fn(m) : m)) }));
    },
    [patchConv],
  );

  const patchArtifact = useCallback(
    (convId: string, msgId: string, index: number, fn: (a: Artifact) => Artifact) => {
      patchMsg(convId, msgId, (m) => ({
        ...m,
        artifacts: (m.artifacts || []).map((a, i) => (i === index ? fn(a) : a)),
      }));
    },
    [patchMsg],
  );

  const installedMeta = useCallback((): SkillMeta[] => {
    return stateRef.current.installed.map((id) => SKILL_MAP.get(id)).filter((x): x is SkillMeta => !!x);
  }, []);

  /* ــــ توليد رد المساعد ــــ */
  const startAssistant = useCallback(
    (convId: string, history: EngineHistoryItem[], userText: string, mode: Mode, attachment?: Attachment) => {
      const controller = new AbortController();
      const msgId = uid();
      const now = Date.now();
      const placeholder: Message = {
        id: msgId,
        role: "assistant",
        mode,
        text: "",
        artifacts: [],
        createdAt: now,
        status: "streaming",
      };
      patchConv(convId, (c) => ({ ...c, updatedAt: now, messages: [...c.messages, placeholder] }));
      streamRef.current = { controller, convId, msgId };

      const input = {
        text: userText,
        mode,
        history,
        skills: installedMeta(),
        device: stateRef.current.device,
        attachment,
        signal: controller.signal,
      };

      void (async () => {
        try {
          for await (const ev of runEngine(input)) {
            if (controller.signal.aborted) break;
            if (ev.type === "delta") {
              setState((s) => ({
                ...s,
                conversations: s.conversations.map((c) =>
                  c.id !== convId
                    ? c
                    : {
                        ...c,
                        messages: c.messages.map((m) => (m.id === msgId ? { ...m, text: m.text + ev.text } : m)),
                      },
                ),
              }));
            } else {
              setState((s) => ({
                ...s,
                conversations: s.conversations.map((c) =>
                  c.id !== convId
                    ? c
                    : {
                        ...c,
                        messages: c.messages.map((m) =>
                          m.id === msgId ? { ...m, artifacts: [...(m.artifacts || []), ev.artifact] } : m,
                        ),
                      },
                ),
              }));
            }
          }
        } catch {
          patchMsg(convId, msgId, (m) => (m.status === "streaming" ? { ...m, status: "error" } : m));
        } finally {
          const aborted = controller.signal.aborted;
          patchMsg(convId, msgId, (m) => {
            if (m.status !== "streaming") return m;
            if (aborted) {
              return {
                ...m,
                status: "stopped",
                text: m.text || "توقّف التوليد قبل أن أكمل. اطلب مني المتابعة عندما تكون جاهزًا.",
              };
            }
            if (!m.text && !(m.artifacts || []).length) {
              return { ...m, status: "error", text: "تعذّر توليد رد الآن. أعد المحاولة بعد لحظة." };
            }
            return { ...m, status: "done" };
          });
          if (streamRef.current?.msgId === msgId) streamRef.current = null;
        }
      })();
    },
    [installedMeta, patchConv, patchMsg],
  );

  /* ــــ إيقاف التوليد ــــ */
  const stopStreaming = useCallback(() => {
    const ref = streamRef.current;
    if (!ref) return;
    streamRef.current = null;
    ref.controller.abort();
    patchMsg(ref.convId, ref.msgId, (m) =>
      m.status === "streaming"
        ? {
            ...m,
            status: "stopped",
            text: m.text || "توقّف التوليد قبل أن أكمل. اطلب مني المتابعة عندما تكون جاهزًا.",
          }
        : m,
    );
  }, [patchMsg]);

  const showToast = useCallback((text: string) => {
    setState((s) => ({ ...s, toast: { id: uid(), text } }));
  }, []);

  /* ــــ المصادقة المحلية ــــ */
  const signIn = useCallback((name: string, email: string) => {
    const user: User = { name: name.trim() || "صديق سِريان", email: email.trim() || "local@siryan.app" };
    setState((s) => ({
      ...s,
      user,
      activeId: null,
      mode: "agent",
      conversations: s.conversations.length === 0 ? seedConversations() : s.conversations,
    }));
  }, []);

  const signOut = useCallback(() => {
    stopStreaming();
    setState((s) => ({ ...s, user: null, activeId: null }));
  }, [stopStreaming]);

  /* ــــ المحادثات ــــ */
  const newChat = useCallback(() => {
    stopStreaming();
    setState((s) => ({ ...s, activeId: null }));
  }, [stopStreaming]);

  const selectChat = useCallback(
    (id: string) => {
      stopStreaming();
      setState((s) => {
        const conv = s.conversations.find((c) => c.id === id);
        if (!conv) return s;
        return { ...s, activeId: id, mode: conv.mode };
      });
    },
    [stopStreaming],
  );

  const deleteChat = useCallback(
    (id: string) => {
      if (streamRef.current?.convId === id) stopStreaming();
      setState((s) => ({
        ...s,
        conversations: s.conversations.filter((c) => c.id !== id),
        activeId: s.activeId === id ? null : s.activeId,
      }));
    },
    [stopStreaming],
  );

  const renameChat = useCallback(
    (id: string, title: string) => {
      const t = title.trim();
      if (!t) return;
      patchConv(id, (c) => ({ ...c, title: t.slice(0, 80), updatedAt: Date.now() }));
    },
    [patchConv],
  );

  const togglePin = useCallback(
    (id: string) => {
      patchConv(id, (c) => ({ ...c, pinned: !c.pinned }));
    },
    [patchConv],
  );

  const setMode = useCallback((mode: Mode) => {
    setState((s) => ({
      ...s,
      mode,
      conversations: s.activeId ? s.conversations.map((c) => (c.id === s.activeId ? { ...c, mode } : c)) : s.conversations,
    }));
  }, []);

  /* ــــ الإرسال ــــ */
  const sendMessage = useCallback(
    (text: string, attachment?: Attachment, modeOverride?: Mode) => {
      const trimmed = text.trim();
      if (!trimmed && !attachment) return;
      if (streamRef.current) return;
      const s = stateRef.current;
      if (!s.user) return;
      const mode = modeOverride || s.mode;
      const existing = s.conversations.find((c) => c.id === s.activeId);
      const convId = existing?.id || uid();
      const history: EngineHistoryItem[] = (existing?.messages || [])
        .filter((m) => m.text && (m.status === "done" || m.status === "stopped"))
        .slice(-10)
        .map((m) => ({ role: m.role, text: m.text.slice(0, 1500) }));
      const userMsg: Message = {
        id: uid(),
        role: "user",
        mode,
        text: trimmed,
        createdAt: Date.now(),
        attachment,
      };
      if (existing) {
        patchConv(convId, (c) => ({ ...c, updatedAt: userMsg.createdAt, messages: [...c.messages, userMsg] }));
      } else {
        const created: Conversation = {
          id: convId,
          title: deriveTitle(trimmed, attachment),
          mode,
          createdAt: userMsg.createdAt,
          updatedAt: userMsg.createdAt,
          messages: [userMsg],
        };
        setState((prev) => ({ ...prev, activeId: convId, conversations: [...prev.conversations, created] }));
      }
      if (s.settings.haptics) haptic(8);
      startAssistant(convId, history, trimmed, mode, attachment);
    },
    [patchConv, startAssistant],
  );

  /* ــــ إعادة التوليد ــــ */
  const regenerate = useCallback(() => {
    if (streamRef.current) return;
    const s = stateRef.current;
    const conv = s.conversations.find((c) => c.id === s.activeId);
    if (!conv) return;
    let aIdx = -1;
    for (let i = conv.messages.length - 1; i >= 0; i--) {
      if (conv.messages[i].role === "assistant") {
        aIdx = i;
        break;
      }
    }
    if (aIdx < 0) return;
    let uIdx = -1;
    for (let i = aIdx - 1; i >= 0; i--) {
      if (conv.messages[i].role === "user") {
        uIdx = i;
        break;
      }
    }
    if (uIdx < 0) return;
    const userMsg = conv.messages[uIdx];
    const target = conv.messages[aIdx];
    const history: EngineHistoryItem[] = conv.messages
      .slice(0, uIdx)
      .filter((m) => m.text)
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text.slice(0, 1500) }));
    patchConv(conv.id, (c) => ({
      ...c,
      messages: c.messages.slice(0, aIdx),
    }));
    startAssistant(conv.id, history, userMsg.text, target.mode || conv.mode, userMsg.attachment);
  }, [patchConv, startAssistant]);

  /* ــــ تعديل رسالة المستخدم وإعادة الإرسال ــــ */
  const editAndResend = useCallback(
    (userMsgId: string, newText: string) => {
      const text = newText.trim();
      if (!text || streamRef.current) return;
      const s = stateRef.current;
      const conv = s.conversations.find((c) => c.id === s.activeId);
      if (!conv) return;
      const idx = conv.messages.findIndex((m) => m.id === userMsgId);
      if (idx < 0) return;
      const original = conv.messages[idx];
      const history: EngineHistoryItem[] = conv.messages
        .slice(0, idx)
        .filter((m) => m.text)
        .slice(-10)
        .map((m) => ({ role: m.role, text: m.text.slice(0, 1500) }));
      const edited: Message = { ...original, id: uid(), text, createdAt: Date.now() };
      patchConv(conv.id, (c) => ({ ...c, updatedAt: edited.createdAt, messages: [...c.messages.slice(0, idx), edited] }));
      startAssistant(conv.id, history, text, conv.mode, original.attachment);
    },
    [patchConv, startAssistant],
  );

  /* ــــ تنفيذ إجراءات الهاتف ــــ */
  const executeDevice = useCallback(
    (msgId: string, artifactIndex: number) => {
      const s = stateRef.current;
      const convId = s.activeId;
      if (!convId) return;
      const conv = s.conversations.find((c) => c.id === convId);
      const msg = conv?.messages.find((m) => m.id === msgId);
      const art = msg?.artifacts?.[artifactIndex];
      if (!art || art.kind !== "device" || art.status !== "proposed") return;
      const actions: DeviceAction[] = art.actions;
      patchArtifact(convId, msgId, artifactIndex, (a) =>
        a.kind === "device" ? { ...a, status: "executing" } : a,
      );

      void (async () => {
        let anySimulated = false;
        for (let i = 0; i < actions.length; i++) {
          const res = await performAction(actions[i]);
          if (res.simulated) anySimulated = true;
          patchArtifact(convId, msgId, artifactIndex, (a) => {
            if (a.kind !== "device") return a;
            return {
              ...a,
              actions: a.actions.map((act, j) =>
                j === i ? { ...act, status: res.ok ? "done" : "failed", result: res.result } : act,
              ),
            };
          });
          await sleep(180);
        }
        patchArtifact(convId, msgId, artifactIndex, (a) =>
          a.kind === "device" ? { ...a, status: "executed", simulated: anySimulated } : a,
        );
        if (stateRef.current.settings.haptics) haptic(16);
      })();
    },
    [patchArtifact],
  );

  const cancelDevice = useCallback(
    (msgId: string, artifactIndex: number) => {
      const convId = stateRef.current.activeId;
      if (!convId) return;
      patchArtifact(convId, msgId, artifactIndex, (a) =>
        a.kind === "device" && a.status === "proposed" ? { ...a, status: "cancelled" } : a,
      );
    },
    [patchArtifact],
  );

  /* ــــ المهارات والإعدادات ــــ */
  const toggleSkill = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      installed: s.installed.includes(id) ? s.installed.filter((x) => x !== id) : [...s.installed, id],
    }));
  }, []);

  const setSettings = useCallback((patch: Partial<Settings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  /* ــــ التحديث عن بُعد ــــ */
  const checkUpdate = useCallback(
    async (announce = false) => {
      const remote = await fetchRemoteVersion();
      if (!remote) {
        if (announce) showToast("تعذّر الوصول إلى خادم التحديثات");
        return;
      }
      if (isNewerVersion(remote.version, APP_VERSION)) {
        setState((s) => ({
          ...s,
          update: remote,
          dismissedUpdate: s.dismissedUpdate === remote.version ? s.dismissedUpdate : null,
        }));
        if (announce) showToast(`يتوفّر إصدار جديد: ${remote.version}`);
      } else if (announce) {
        showToast("أنت على أحدث إصدار");
      }
    },
    [showToast],
  );

  const simulateUpdate = useCallback(() => {
    const next = bumpMinor(APP_VERSION);
    setState((s) => ({
      ...s,
      dismissedUpdate: null,
      update: {
        version: next,
        codename: "معاينة",
        notes:
          "هذا إشعار تجريبي لمحاكاة وصول تحديث عن بُعد: يظهر الشريط أعلى صندوق المحادثة، ويأخذك زر «تحديث الآن» إلى رابط تنزيل النسخة الجديدة (APK) في صفحة الإصدارات.",
        apkUrl: DEFAULT_APK_URL,
        size: "1.1 ميغابايت",
        simulated: true,
      },
    }));
  }, []);

  const dismissUpdate = useCallback(() => {
    setState((s) => ({ ...s, dismissedUpdate: s.update?.version ?? null }));
  }, []);

  const installUpdate = useCallback(() => {
    const u = stateRef.current.update;
    if (!u) return;
    if (u.simulated || isNative()) {
      openExternal(u.apkUrl || DEFAULT_APK_URL);
      showToast(u.simulated ? "سيُفتح رابط التنزيل في المتصفح" : "جارٍ فتح رابط تنزيل النسخة الجديدة…");
    } else {
      showToast("جارٍ تحديث التطبيق…");
      location.reload();
    }
  }, [showToast]);

  const openLink = useCallback((url: string) => openExternal(url), []);

  useEffect(() => {
    void checkUpdate();
    const onVis = () => {
      if (document.visibilityState === "visible") void checkUpdate();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [checkUpdate]);

  const activeConversation = useMemo(
    () => state.conversations.find((c) => c.id === state.activeId) || null,
    [state.conversations, state.activeId],
  );
  const installedSkills = useMemo(
    () => state.installed.map((id) => SKILL_MAP.get(id)).filter((x): x is SkillMeta => !!x),
    [state.installed],
  );
  const updateAvailable = useMemo(
    () => (state.update && state.dismissedUpdate !== state.update.version ? state.update : null),
    [state.update, state.dismissedUpdate],
  );

  const value = useMemo<SiryanContextValue>(
    () => ({
      state,
      activeConversation,
      installedSkills,
      updateAvailable,
      signIn,
      signOut,
      newChat,
      selectChat,
      deleteChat,
      renameChat,
      togglePin,
      setMode,
      sendMessage,
      stopStreaming,
      regenerate,
      editAndResend,
      executeDevice,
      cancelDevice,
      toggleSkill,
      setSettings,
      showToast,
      checkUpdate,
      simulateUpdate,
      dismissUpdate,
      installUpdate,
      openLink,
    }),
    [
      state,
      activeConversation,
      installedSkills,
      updateAvailable,
      signIn,
      signOut,
      newChat,
      selectChat,
      deleteChat,
      renameChat,
      togglePin,
      setMode,
      sendMessage,
      stopStreaming,
      regenerate,
      editAndResend,
      executeDevice,
      cancelDevice,
      toggleSkill,
      setSettings,
      showToast,
      checkUpdate,
      simulateUpdate,
      dismissUpdate,
      installUpdate,
      openLink,
    ],
  );

  return <SiryanContext.Provider value={value}>{children}</SiryanContext.Provider>;
}

export function useSiryan(): SiryanContextValue {
  const ctx = useContext(SiryanContext);
  if (!ctx) throw new Error("useSiryan must be used within SiryanProvider");
  return ctx;
}

export { MAX_ATTACHMENT_TEXT };
