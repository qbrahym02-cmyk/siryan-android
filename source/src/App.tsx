import { lazy, Suspense, useEffect, useRef } from "react";
import { Logo } from "@/components/Icons";
import { AppProvider, useApp, useRoute } from "@/lib/store";
import { APP_VERSION, fetchRemoteVersion, isNewer } from "@/lib/update";
import Chat from "@/pages/Chat";
import Login from "@/pages/Login";

// معرض الواجهة يُحمّل عند الطلب فقط (Route #/showcase)
const Showcase = lazy(() => import("./pages/Showcase"));

function Toaster() {
  const { toastMsg } = useApp();
  if (!toastMsg) return null;
  return (
    <div key={toastMsg.id} className="pointer-events-none fixed inset-x-0 top-4 z-[90] flex justify-center px-4">
      <div className="anim-toast max-w-[92%] rounded-full bg-ink px-4 py-2 text-center text-[12.5px] font-medium text-bg shadow-xl">
        {toastMsg.text}
      </div>
    </div>
  );
}

function RouteLoader() {
  return (
    <div className="grid min-h-dvh place-items-center bg-bg">
      <div className="flex flex-col items-center gap-3">
        <div className="drift">
          <Logo className="h-12 w-12" rounded="rounded-[16px]" />
        </div>
        <span className="text-[12px] text-muted">جارٍ فتح معرض الواجهة…</span>
      </div>
    </div>
  );
}

function Shell() {
  const route = useRoute();
  const { user, toast } = useApp();
  const checkedRef = useRef(false);

  // فحص التحديثات عند التشغيل: يقرأ version.json المنشور بجوار التطبيق
  useEffect(() => {
    if (checkedRef.current) return;
    checkedRef.current = true;
    let cancelled = false;
    void (async () => {
      const info = await fetchRemoteVersion();
      if (!cancelled && info && isNewer(info.version, APP_VERSION)) {
        toast(`يتوفّر تحديث جديد (${info.version}) — أعد تحميل الصفحة للحصول عليه`);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [toast]);

  if (route === "showcase") {
    return (
      <>
        <Suspense fallback={<RouteLoader />}>
          <Showcase />
        </Suspense>
        <Toaster />
      </>
    );
  }

  return (
    <>
      {user ? <Chat /> : <Login />}
      <Toaster />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
