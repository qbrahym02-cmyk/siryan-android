import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DEFAULT_SKILLS, SKILLS } from "./skills";
import type { Conversation, Message, Mode, Settings, ThemePref, ToastMsg, User } from "./types";

const STORAGE_KEY = "siryan.v1";
const SKILL_IDS = new Set(SKILLS.map((s) => s.id));

export function uid(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  } catch {
    /* بعض البيئات تمنع crypto.randomUUID */
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  skills: DEFAULT_SKILLS,
  serverUrl: "",
  lastMode: "agent",
};

interface AppState {
  user: User | null;
  convs: Conversation[];
  activeId: string | null;
  settings: Settings;
}

interface AppContextValue extends AppState {
  resolvedTheme: "light" | "dark";
  toastMsg: ToastMsg | null;
  signIn(user: User): void;
  signOut(): void;
  setActive(id: string | null): void;
  newChat(): void;
  createConversation(conv: Conversation): void;
  deleteConversation(id: string): void;
  renameConversation(id: string, title: string): void;
  addMessage(convId: string, msg: Message): void;
  patchMessage(convId: string, msgId: string, patch: Partial<Message>): void;
  removeMessage(convId: string, msgId: string): void;
  updateSettings(patch: Partial<Settings>): void;
  toast(text: string): void;
}

const EMPTY_STATE: AppState = {
  user: null,
  convs: [],
  activeId: null,
  settings: DEFAULT_SETTINGS,
};

function isMode(value: unknown): value is Mode {
  return value === "agent" || value === "plan" || value === "phone";
}

function sanitizeSettings(input: unknown): Settings {
  const raw = (input ?? {}) as Partial<Settings>;
  const theme: ThemePref = raw.theme === "light" || raw.theme === "dark" || raw.theme === "system" ? raw.theme : DEFAULT_SETTINGS.theme;
  const skills = Array.isArray(raw.skills) ? raw.skills.filter((id): id is string => typeof id === "string" && SKILL_IDS.has(id)) : DEFAULT_SETTINGS.skills;
  return {
    theme,
    skills: Array.from(new Set(skills)),
    serverUrl: typeof raw.serverUrl === "string" ? raw.serverUrl : "",
    lastMode: isMode(raw.lastMode) ? raw.lastMode : "agent",
  };
}

function sanitizeConversation(input: unknown): Conversation | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Partial<Conversation> & { messages?: unknown };
  if (typeof raw.id !== "string") return null;
  const messages: Message[] = Array.isArray(raw.messages)
    ? raw.messages
        .filter((m): m is Message => {
          if (!m || typeof m !== "object") return false;
          const mm = m as Partial<Message>;
          return typeof mm.id === "string" && (mm.role === "user" || mm.role === "assistant") && typeof mm.content === "string";
        })
        .map((m) => ({ ...m }))
    : [];
  const createdAt = Number(raw.createdAt) || Date.now();
  return {
    id: raw.id,
    title: typeof raw.title === "string" && raw.title.trim() ? raw.title : "محادثة",
    createdAt,
    updatedAt: Number(raw.updatedAt) || createdAt,
    mode: isMode(raw.mode) ? raw.mode : "agent",
    messages,
  };
}

function sanitizeUser(input: unknown): User | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Partial<User>;
  if (typeof raw.name !== "string") return null;
  return {
    name: raw.name,
    email: typeof raw.email === "string" ? raw.email : "",
    guest: Boolean(raw.guest),
  };
}

function loadState(): AppState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const convs = Array.isArray(parsed.convs)
      ? parsed.convs.map(sanitizeConversation).filter((c): c is Conversation => Boolean(c))
      : [];
    const activeId = typeof parsed.activeId === "string" && convs.some((c) => c.id === parsed.activeId) ? parsed.activeId : null;
    return {
      user: sanitizeUser(parsed.user),
      convs,
      activeId,
      settings: sanitizeSettings(parsed.settings),
    };
  } catch {
    return EMPTY_STATE;
  }
}

const AppCtx = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState());
  const [toastMsg, setToastMsg] = useState<ToastMsg | null>(null);
  const [systemDark, setSystemDark] = useState<boolean>(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const resolvedTheme: "light" | "dark" =
    state.settings.theme === "system" ? (systemDark ? "dark" : "light") : state.settings.theme;

  // تطبيق المظهر على المستند
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.style.colorScheme = resolvedTheme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", resolvedTheme === "dark" ? "#0a0d0e" : "#0f7a6b");
  }, [resolvedTheme]);

  // حفظ الحالة محليًا (المحادثات، المهارات، الإعدادات)
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* التخزين ممتلئ أو محظور */
    }
  }, [state]);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  const toast = useCallback((text: string) => {
    setToastMsg({ id: Date.now(), text });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2800);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      ...state,
      resolvedTheme,
      toastMsg,
      toast,
      signIn: (user) => setState((s) => ({ ...s, user })),
      signOut: () => setState((s) => ({ ...s, user: null, activeId: null })),
      setActive: (id) => setState((s) => ({ ...s, activeId: id })),
      newChat: () => setState((s) => ({ ...s, activeId: null })),
      createConversation: (conv) => setState((s) => ({ ...s, convs: [conv, ...s.convs], activeId: conv.id })),
      deleteConversation: (id) =>
        setState((s) => ({
          ...s,
          convs: s.convs.filter((c) => c.id !== id),
          activeId: s.activeId === id ? null : s.activeId,
        })),
      renameConversation: (id, title) => {
        const clean = title.trim();
        if (!clean) return;
        setState((s) => ({ ...s, convs: s.convs.map((c) => (c.id === id ? { ...c, title: clean } : c)) }));
      },
      addMessage: (convId, msg) =>
        setState((s) => ({
          ...s,
          convs: s.convs.map((c) => (c.id === convId ? { ...c, messages: [...c.messages, msg], updatedAt: Date.now() } : c)),
        })),
      patchMessage: (convId, msgId, patch) =>
        setState((s) => ({
          ...s,
          convs: s.convs.map((c) =>
            c.id === convId ? { ...c, messages: c.messages.map((m) => (m.id === msgId ? { ...m, ...patch } : m)) } : c,
          ),
        })),
      removeMessage: (convId, msgId) =>
        setState((s) => ({
          ...s,
          convs: s.convs.map((c) => (c.id === convId ? { ...c, messages: c.messages.filter((m) => m.id !== msgId) } : c)),
        })),
      updateSettings: (patch) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
    }),
    [state, resolvedTheme, toastMsg, toast],
  );

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}

export type Route = "app" | "showcase";

function parseRoute(): Route {
  if (typeof window === "undefined") return "app";
  const hash = window.location.hash.replace(/^#\/?/, "").split("?")[0];
  return hash === "showcase" ? "showcase" : "app";
}

/** توجيه بسيط عبر الـhash: #/ للتطبيق و #/showcase لمعرض الواجهة. */
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(parseRoute);
  useEffect(() => {
    const onHash = () => setRoute(parseRoute());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  return route;
}
