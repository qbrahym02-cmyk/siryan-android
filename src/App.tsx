import { useEffect, useMemo, useState } from "react";
import { SiryanProvider, useSiryan } from "./lib/store";
import { applyFont, applyTheme } from "./lib/platform";
import Chat from "./pages/Chat";
import Login from "./pages/Login";
import Showcase from "./pages/Showcase";

function useHash(): string {
  const [hash, setHash] = useState<string>(() => window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return hash;
}

function Root() {
  const { state } = useSiryan();
  const hash = useHash();

  const route = useMemo(() => {
    const raw = hash.replace(/^#/, "") || "/";
    const [p, qs] = raw.split("?");
    return { path: p || "/", query: new URLSearchParams(qs || "") };
  }, [hash]);

  /* المظهر والخط */
  useEffect(() => {
    applyTheme(state.settings.theme);
    applyFont(state.settings.font);
  }, [state.settings.theme, state.settings.font]);

  /* العودة إلى أعلى الصفحة عند تغيير المسار */
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route.path]);

  if (route.path.startsWith("/showcase")) return <Showcase />;
  if (!state.user) return <Login />;
  return <Chat demo={route.query.get("demo")} />;
}

export default function App() {
  return (
    <SiryanProvider>
      <Root />
    </SiryanProvider>
  );
}
