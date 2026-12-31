import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

/** يُستدعى مرة واحدة عند تشغيل التطبيق لالتقاط دعوة التثبيت من المتصفح. */
export function initPwa(): void {
  if (typeof window === "undefined") return;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferred = event as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    notify();
  });
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return standalone || iosStandalone;
}

/** حالة التثبيت + دالة إظهار نافذة التثبيت الأصلية في المتصفح. */
export function usePwaInstall() {
  const [, force] = useState(0);
  useEffect(() => {
    const listener = () => force((n) => n + 1);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return {
    canInstall: Boolean(deferred),
    standalone: isStandalone(),
    async install(): Promise<boolean> {
      const event = deferred;
      if (!event) return false;
      try {
        await event.prompt();
        const choice = await event.userChoice;
        deferred = null;
        notify();
        return choice.outcome === "accepted";
      } catch {
        return false;
      }
    },
  };
}

/** تسجيل Service Worker في نسخة الإنتاج فقط (وعلى http/https فقط). */
export function registerServiceWorker(): void {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  const http = window.location.protocol === "http:" || window.location.protocol === "https:";
  if (!import.meta.env.PROD || !http) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      /* التسجيل غير متاح في هذه البيئة */
    });
  });
}
