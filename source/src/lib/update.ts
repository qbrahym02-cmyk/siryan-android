export const APP_VERSION = "2.4.0";
export const APP_CODENAME = "Aurora";

/** نسخة الإصدار المنشورة على الإنترنت — تُستخدم كبديل عند تشغيل التطبيق من داخل حزمة APK. */
export const REMOTE_VERSION_URL = "https://qbrahym02-cmyk.github.io/siryan-android/version.json";

export interface RemoteVersion {
  version: string;
  notes?: string;
  url?: string;
  android?: { url?: string; release?: string; published?: boolean; size?: string };
}

async function readVersion(url: string): Promise<RemoteVersion | null> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as RemoteVersion;
    if (!data || typeof data.version !== "string") return null;
    return data;
  } catch {
    return null;
  }
}

/**
 * يقرأ ملف الإصدار المنشور بجوار التطبيق (version.json)، وإن تعذّر — كما في تطبيق أندرويد
 * الذي يعمل من file:// — يقرأه من الموقع الرسمي. عند نشر نسخة أحدث يُظهر التطبيق إشعار تحديث.
 */
export async function fetchRemoteVersion(): Promise<RemoteVersion | null> {
  const stamp = `?ts=${Date.now()}`;
  const local = await readVersion(`./version.json${stamp}`);
  if (local) return local;
  if (typeof window !== "undefined" && window.location.protocol === "file:") {
    return readVersion(`${REMOTE_VERSION_URL}${stamp}`);
  }
  return null;
}

export function isNewer(remote: string, local: string): boolean {
  const a = remote.split(/[.\-+]/).slice(0, 3).map((n) => parseInt(n, 10) || 0);
  const b = local.split(/[.\-+]/).slice(0, 3).map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return false;
}
