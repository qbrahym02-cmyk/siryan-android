export const APP_VERSION = "2.4.0";
export const APP_CODENAME = "Aurora";

export interface RemoteVersion {
  version: string;
  notes?: string;
  url?: string;
}

/**
 * يقرأ ملف الإصدار المنشور بجوار التطبيق (version.json).
 * عند نشر نسخة أحدث منه، يُظهر التطبيق إشعار تحديث للمستخدم.
 */
export async function fetchRemoteVersion(): Promise<RemoteVersion | null> {
  try {
    const res = await fetch(`./version.json?ts=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as RemoteVersion;
    if (!data || typeof data.version !== "string") return null;
    return data;
  } catch {
    return null;
  }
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
