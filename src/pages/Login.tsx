import { useState, type FormEvent } from "react";
import { APP_VERSION } from "../lib/platform";
import { useSiryan } from "../lib/store";
import { SKILLS } from "../data/skills";
import { IconAgent, IconListChecks, IconShield, IconSparkles, Logo } from "../components/Icons";

const fieldCls =
  "w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-[14px] text-white placeholder:text-white/25 outline-none transition focus:border-[#ff7a45]/60 focus:bg-white/[0.06] focus:ring-4 focus:ring-[#ff7a45]/10";

export default function Login() {
  const { signIn } = useSiryan();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!name.trim()) {
      setErr("اكتب اسمك أولًا لنعرف كيف نخاطبك");
      return;
    }
    signIn(name, email);
  };

  const features: { Icon: typeof IconListChecks; title: string; desc: string }[] = [
    { Icon: IconListChecks, title: "ثلاثة أوضاع في زر + واحد", desc: "تخطيط · وكيل · هاتف، بجانب صندوق الرسالة" },
    { Icon: IconSparkles, title: `${SKILLS.length} مهارة جاهزة للتثبيت`, desc: "تطوير، تصميم، كتابة، تحليل وأكثر" },
    { Icon: IconAgent, title: "تحكّم بهاتفك من المحادثة", desc: "تطبيقات، صوت، فلاش، مشاركة — بعد موافقتك" },
    { Icon: IconShield, title: "بلا BYOK وبلا مفاتيح", desc: "المحادثات تبقى على جهازك" },
  ];

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-[#07080b] text-[#f5f2ec]">
      {/* خلفية شفق */}
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(58% 48% at 82% -4%, rgba(255,122,69,.24), transparent 70%)," +
            "radial-gradient(46% 42% at 8% 6%, rgba(118,110,255,.17), transparent 72%)," +
            "radial-gradient(50% 42% at 52% 112%, rgba(255,176,100,.12), transparent 72%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        aria-hidden="true"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(70% 60% at 50% 30%, black, transparent 75%)",
          WebkitMaskImage: "radial-gradient(70% 60% at 50% 30%, black, transparent 75%)",
        }}
      />

      <div
        className="relative mx-auto flex min-h-[100dvh] w-full max-w-6xl flex-col items-center justify-center gap-8 px-5 desk:flex-row desk:items-stretch desk:gap-12 desk:py-16"
        style={{
          paddingTop: "max(2.25rem, env(safe-area-inset-top))",
          paddingBottom: "max(2.25rem, env(safe-area-inset-bottom))",
        }}
      >
        {/* الهوية */}
        <section className="flex w-full max-w-[26rem] flex-col items-center text-center desk:flex-1 desk:items-start desk:justify-center desk:text-start">
          <div className="flex items-center gap-3">
            <Logo size={44} />
            <div className="text-start">
              <p className="text-[19px] font-bold leading-none">سِريان</p>
              <p className="mt-1 text-[9px] font-medium tracking-[0.24em] text-white/40" dir="ltr">
                SIRYAN
              </p>
            </div>
          </div>

          <h1 className="login-title mt-7 text-[30px] font-bold leading-[1.4] desk:mt-9 desk:text-[42px] desk:leading-[1.28]">
            محادثة واحدة.
            <br />
            <span className="brand-text">كل شيء يتدفّق.</span>
          </h1>
          <p className="login-tagline mt-4 max-w-[24rem] text-[13.5px] leading-[1.95] text-white/60 desk:max-w-[27rem] desk:text-[14.5px]">
            مساعدك العربي الذي يخطّط معك، ينفّذ مهامك، ويتحكّم بهاتفك بعد موافقتك — من دون أي مفتاح API على جهازك.
          </p>

          <ul className="login-features mt-8 hidden w-full max-w-[27rem] flex-col gap-3.5 desk:flex">
            {features.map((f) => (
              <li key={f.title} className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.045] text-[#ffb26b]">
                  <f.Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold text-white/90">{f.title}</span>
                  <span className="mt-0.5 block text-[11.5px] leading-relaxed text-white/45">{f.desc}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* الاستمارة */}
        <section className="w-full max-w-[26rem] self-center rounded-[1.9rem] border border-white/10 bg-[#0d0f15]/85 p-6 shadow-[0_44px_110px_-44px_rgba(0,0,0,.95)] backdrop-blur-xl desk:p-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[18px] font-bold">تسجيل الدخول</h2>
            <span className="chip border-white/10 text-white/45">v{APP_VERSION}</span>
          </div>
          <p className="mt-1.5 text-[12px] leading-relaxed text-white/50">
            أدخل اسمك لتبدأ. هذا دخول محلي تجريبي — بياناتك لا تُرسل إلى أي خادم.
          </p>

          <form onSubmit={submit} className="mt-5 space-y-3.5" noValidate>
            <label className="block">
              <span className="mb-1.5 block text-[11.5px] font-medium text-white/70">الاسم</span>
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErr(null);
                }}
                placeholder="مثال: براهيم"
                autoComplete="name"
                aria-invalid={!!err}
                aria-describedby={err ? "login-err" : undefined}
                className={fieldCls}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[11.5px] font-medium text-white/70">
                البريد الإلكتروني <span className="font-normal text-white/35">(اختياري)</span>
              </span>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                type="email"
                autoComplete="email"
                dir="ltr"
                className={fieldCls + " text-start"}
              />
            </label>
            {err && (
              <p id="login-err" role="alert" className="text-[11.5px] text-red-300">
                {err}
              </p>
            )}
            <button type="submit" className="btn-primary w-full py-3 text-[14px]">
              الدخول إلى سِريان
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-[10.5px] text-white/30">
            <span className="h-px flex-1 bg-white/10" />
            أو
            <span className="h-px flex-1 bg-white/10" />
          </div>

          <button
            type="button"
            onClick={() => signIn("ضيف سِريان", "guest@siryan.app")}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-white/12 px-4 py-2.5 text-[12.5px] font-medium text-white/85 transition hover:bg-white/[0.06] active:scale-[.98]"
          >
            <IconSparkles className="h-4 w-4 text-[#ffb26b]" />
            تجربة سريعة كضيف
          </button>

          <ul className="login-features-m mt-5 space-y-2 border-t border-white/[0.07] pt-4 text-[11px] leading-relaxed text-white/40 desk:hidden">
            {features.slice(0, 3).map((f) => (
              <li key={f.title} className="flex items-center gap-2">
                <f.Icon className="h-3.5 w-3.5 shrink-0 text-[#ffb26b]" />
                <span>{f.title}</span>
              </li>
            ))}
          </ul>

          <p className="login-legal mt-4 text-center text-[10.5px] leading-relaxed text-white/30">
            بالمتابعة أنت توافق على أن هذا تطبيق تجريبي محلي.
          </p>
        </section>
      </div>
    </div>
  );
}
