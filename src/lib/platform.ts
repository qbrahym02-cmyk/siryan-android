import type { ActionKind, DeviceAction, DeviceSnapshot, UpdateInfo } from "./types";

export const APP_VERSION = "3.0.0";
export const APP_CODENAME = "سُهيل";
export const REMOTE_VERSION_URL = "https://qbrahym02-cmyk.github.io/siryan-android/version.json";
export const DEFAULT_APK_URL =
  "https://github.com/qbrahym02-cmyk/siryan-android/releases/download/android-latest/siryan-android.apk";

interface NativeBridge {
  deviceInfo(): string;
  openUrl(url: string): string;
  share(text: string): string;
  openApp(name: string): string;
  vibrate(ms: number): string;
  torch(on: boolean): string;
  volume(cmd: string): string;
  httpGet(url: string): string;
}

declare global {
  interface Window {
    SiryanNative?: NativeBridge;
  }
}

const bridge = (): NativeBridge | null => (typeof window !== "undefined" && window.SiryanNative) || null;

/** هل نعمل داخل تطبيق أندرويد (WebView) أم في المتصفح؟ */
export const isNative = (): boolean => !!bridge();

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function parseNative(res: string): { ok: boolean; result: string } {
  const s = String(res ?? "");
  const i = s.indexOf("|");
  if (i === -1) return { ok: s !== "ERR", result: s };
  const head = s.slice(0, i);
  const body = s.slice(i + 1);
  return { ok: head !== "ERR", result: body || head };
}

/* ───────────────────────── جهاز المستخدم ───────────────────────── */

export async function getDeviceInfo(): Promise<DeviceSnapshot> {
  const b = bridge();
  if (b) {
    try {
      const raw = JSON.parse(b.deviceInfo());
      return {
        native: true,
        model: String(raw.model || "هاتف أندرويد"),
        android: String(raw.android || "—"),
        battery: typeof raw.battery === "number" ? raw.battery : null,
        charging: !!raw.charging,
        network: String(raw.network || "—"),
        storage: String(raw.storage || "—"),
      };
    } catch {
      /* نكمل بالقيم التوضيحية */
    }
  }
  return {
    native: false,
    model: "معاينة المتصفح",
    android: "14",
    battery: 84,
    charging: true,
    network: "Wi‑Fi",
    storage: "28 غيغابايت متاحة من 128",
  };
}

export interface ActionResult {
  ok: boolean;
  result: string;
  simulated?: boolean;
}

const APP_LABEL = (a: DeviceAction) => a.label.replace(/^فتح\s+/, "") || a.payload || "التطبيق";

/** ينفّذ إجراءً على الهاتف إن كان الجسر الأصلي متاحًا، وإلا يحاكي النتيجة في المعاينة. */
export async function performAction(action: DeviceAction): Promise<ActionResult> {
  const b = bridge();
  const kind: ActionKind = action.kind;

  if (b) {
    try {
      let res = "";
      if (kind === "open_app") res = b.openApp(action.payload || APP_LABEL(action));
      else if (kind === "open_url") res = b.openUrl(action.payload || "");
      else if (kind === "share") res = b.share(action.payload || "");
      else if (kind === "vibrate") res = b.vibrate(Number(action.payload || 400));
      else if (kind === "torch_on") res = b.torch(true);
      else if (kind === "torch_off") res = b.torch(false);
      else if (kind === "volume_up") res = b.volume("up");
      else if (kind === "volume_down") res = b.volume("down");
      else if (kind === "volume_mute") res = b.volume("mute");
      else if (kind === "device_info") return { ok: true, result: "قُرئت حالة الجهاز من النظام" };
      const parsed = parseNative(res);
      return { ok: parsed.ok, result: parsed.result };
    } catch {
      return { ok: false, result: "تعذّر تنفيذ الإجراء على الجهاز" };
    }
  }

  // معاينة المتصفح: نحاكي النتيجة بوضوح ونشير إلى ذلك في بطاقة الإجراء.
  await wait(520);
  switch (kind) {
    case "open_app":
      return { ok: true, simulated: true, result: `محاكاة · سيُفتح «${APP_LABEL(action)}» على هاتفك` };
    case "open_url":
      return { ok: true, simulated: true, result: "محاكاة · سيُفتح الرابط في متصفح الهاتف" };
    case "share":
      return { ok: true, simulated: true, result: "محاكاة · ستظهر قائمة المشاركة في أندرويد" };
    case "vibrate":
      return { ok: true, simulated: true, result: "محاكاة · اهتزاز 400 ملّي ثانية" };
    case "torch_on":
      return { ok: true, simulated: true, result: "محاكاة · سيُضاء الفلاش" };
    case "torch_off":
      return { ok: true, simulated: true, result: "محاكاة · سيُطفأ الفلاش" };
    case "volume_up":
      return { ok: true, simulated: true, result: "محاكاة · يرتفع صوت الوسائط درجة واحدة" };
    case "volume_down":
      return { ok: true, simulated: true, result: "محاكاة · ينخفض صوت الوسائط درجة واحدة" };
    case "volume_mute":
      return { ok: true, simulated: true, result: "محاكاة · يُكتم صوت الوسائط" };
    default:
      return { ok: true, simulated: true, result: "محاكاة · قراءة حالة الجهاز" };
  }
}

/* ───────────────────────── أدوات مساعدة ───────────────────────── */

export function haptic(ms = 12): void {
  const b = bridge();
  if (b) {
    try {
      b.vibrate(ms);
      return;
    } catch {
      /* تجاهل */
    }
  }
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* تجاهل */
  }
}

export function openExternal(url: string): void {
  const safe = /^(https?:|mailto:)/i.test(url) ? url : `https://${url.replace(/^\/+/, "")}`;
  const b = bridge();
  if (b) {
    try {
      b.openUrl(safe);
      return;
    } catch {
      /* تجاهل */
    }
  }
  window.open(safe, "_blank", "noopener,noreferrer");
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* المحاولة الاحتياطية */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export async function shareText(text: string): Promise<boolean> {
  const b = bridge();
  if (b) {
    try {
      const parsed = parseNative(b.share(text));
      return parsed.ok;
    } catch {
      /* تجاهل */
    }
  }
  try {
    if (navigator.share) {
      await navigator.share({ title: "سِريان", text });
      return true;
    }
  } catch {
    /* المستخدم أغلق القائمة */
  }
  return copyText(text);
}

/* ───────────────────────── التحديث عن بُعد ───────────────────────── */

export function isNewerVersion(remote: string, current: string): boolean {
  const a = remote.split(".").map((x) => parseInt(x, 10) || 0);
  const b = current.split(".").map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] || 0) - (b[i] || 0);
    if (d !== 0) return d > 0;
  }
  return false;
}

/** يقرأ ملف الإصدار: من الشبكة في المتصفح، ومن جسر أندرويد داخل WebView (file://). */
export async function fetchRemoteVersion(): Promise<UpdateInfo | null> {
  let raw: string | null = null;
  const b = bridge();
  if (b) {
    try {
      raw = b.httpGet(REMOTE_VERSION_URL);
    } catch {
      raw = null;
    }
    if (raw && raw.startsWith("ERR|")) raw = null;
  } else {
    try {
      const r = await fetch(`./version.json?ts=${Date.now()}`, { cache: "no-store" });
      if (r.ok) raw = await r.text();
    } catch {
      raw = null;
    }
  }
  if (!raw) return null;
  try {
    const j = JSON.parse(raw);
    if (!j.version) return null;
    return {
      version: String(j.version),
      codename: j.codename ? String(j.codename) : undefined,
      notes: j.notes ? String(j.notes) : undefined,
      apkUrl: j.android?.url ? String(j.android.url) : DEFAULT_APK_URL,
      size: j.android?.size ? String(j.android.size) : undefined,
    };
  } catch {
    return null;
  }
}

export function applyTheme(pref: "dark" | "light" | "system"): void {
  const dark = pref === "system" ? !window.matchMedia("(prefers-color-scheme: light)").matches : pref === "dark";
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  document.documentElement.style.background = dark ? "#08090C" : "#F8F6F1";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#08090C" : "#F8F6F1");
}

export function applyFont(font: "sm" | "md" | "lg"): void {
  document.documentElement.style.setProperty("--fs", font === "sm" ? "0.94" : font === "lg" ? "1.12" : "1");
}

export const formatTime = (ts: number): string => {
  try {
    return new Intl.DateTimeFormat("ar-DZ-u-nu-latn", { hour: "2-digit", minute: "2-digit" }).format(new Date(ts));
  } catch {
    return "";
  }
};

export const formatSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} بايت`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} كيلوبايت`;
  return `${(bytes / 1048576).toFixed(1)} ميغابايت`;
};
