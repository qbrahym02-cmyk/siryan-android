import { useState, type FormEvent } from "react";
import { Icon, Logo } from "@/components/Icons";
import { useApp } from "@/lib/store";
import { APP_VERSION } from "@/lib/update";

type Tab = "signin" | "signup";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const VISUAL_FEATURES = [
  "قائمة جانبية هادئة للمحادثات، بروح ChatGPT.",
  "أوضاع: تخطيط، وكيل، وهاتف — كلها داخل المحادثة.",
  "مكتبة مهارات مدمجة تعمل دون اتصال.",
  "مظهر داكن وفاتح بتصميم عربي أولًا.",
];

/** شاشة الدخول: نموذج محلي (معاينة) + لوحة تعريفية بصرية على الشاشات الكبيرة. */
export default function Login() {
  const { signIn, toast } = useApp();
  const [tab, setTab] = useState<Tab>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({});

  function switchTab(next: Tab) {
    setTab(next);
    setErrors({});
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: { name?: string; email?: string; password?: string } = {};
    const cleanEmail = email.trim();
    if (tab === "signup" && name.trim().length < 2) next.name = "اكتب اسمك الكامل (حرفان على الأقل).";
    if (!EMAIL_RE.test(cleanEmail)) next.email = "أدخل بريدًا إلكترونيًا صحيحًا.";
    if (password.length < 6) next.password = "كلمة المرور يجب ألا تقل عن 6 أحرف.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const displayName =
      tab === "signup" && name.trim()
        ? name.trim()
        : cleanEmail.split("@")[0].replace(/[._-]+/g, " ").trim() || "صديق سيريان";
    signIn({ name: displayName, email: cleanEmail });
    toast(tab === "signup" ? "أهلًا بك في سيريان" : "تم تسجيل الدخول");
  }

  function guest() {
    signIn({ name: "ضيف", email: "", guest: true });
    toast("تم الدخول بوضع الضيوف");
  }

  return (
    <div className="flex min-h-dvh w-full bg-bg text-ink">
      {/* نموذج الدخول — العمود الأول (يمين في RTL) */}
      <section className="flex w-full flex-col lg:w-[46%]">
        <header className="flex items-center justify-between gap-3 px-6 pt-6 sm:px-10">
          <div className="flex items-center gap-2.5">
            <Logo className="h-9 w-9" rounded="rounded-[12px]" />
            <div className="leading-tight">
              <div className="text-[16px] font-semibold tracking-tight">سيريان</div>
              <div className="text-[10.5px] text-muted">مساعدك الذكي</div>
            </div>
          </div>
          <a
            href="#/showcase"
            className="inline-flex items-center gap-1.5 text-[12px] text-muted transition-colors hover:text-accent"
          >
            معرض الواجهة
            <Icon name="external" className="h-3.5 w-3.5" />
          </a>
        </header>

        <div className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10">
          <div className="w-full max-w-[400px]">
            <h1 className="text-[27px] font-semibold leading-tight tracking-tight">
              {tab === "signin" ? "مرحبًا بعودتك" : "أنشئ حسابك"}
            </h1>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
              سجّل الدخول لمتابعة محادثاتك ومهاراتك على كل أجهزتك.
            </p>

            <div
              className="mt-6 grid grid-cols-2 gap-1 rounded-2xl bg-surface2 p-1"
              role="tablist"
              aria-label="تسجيل الدخول أو حساب جديد"
            >
              {(["signin", "signup"] as Tab[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={tab === item}
                  onClick={() => switchTab(item)}
                  className={`rounded-xl px-3 py-2 text-[12.5px] transition-colors ${
                    tab === item ? "bg-surface font-medium text-ink shadow-sm" : "text-muted hover:text-ink"
                  }`}
                >
                  {item === "signin" ? "تسجيل الدخول" : "حساب جديد"}
                </button>
              ))}
            </div>

            <form onSubmit={submit} noValidate className="mt-5 space-y-4">
              {tab === "signup" ? (
                <div>
                  <label htmlFor="login-name" className="mb-1.5 block text-[12px] font-medium">
                    الاسم الكامل
                  </label>
                  <input
                    id="login-name"
                    name="name"
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="مثال: ليان أحمد"
                    className="field"
                    aria-invalid={Boolean(errors.name)}
                  />
                  {errors.name ? <p className="mt-1.5 text-[12px] text-danger">{errors.name}</p> : null}
                </div>
              ) : null}

              <div>
                <label htmlFor="login-email" className="mb-1.5 block text-[12px] font-medium">
                  البريد الإلكتروني
                </label>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  dir="ltr"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@example.com"
                  className="field"
                  style={{ textAlign: "left" }}
                  aria-invalid={Boolean(errors.email)}
                />
                {errors.email ? <p className="mt-1.5 text-[12px] text-danger">{errors.email}</p> : null}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <label htmlFor="login-password" className="block text-[12px] font-medium">
                    كلمة المرور
                  </label>
                  {tab === "signin" ? (
                    <button
                      type="button"
                      onClick={() => toast("نسخة المعاينة: استخدم أي كلمة مرور (6 أحرف أو أكثر)")}
                      className="text-[11.5px] text-accent"
                    >
                      نسيت كلمة المرور؟
                    </button>
                  ) : null}
                </div>
                <input
                  id="login-password"
                  name="password"
                  type="password"
                  autoComplete={tab === "signin" ? "current-password" : "new-password"}
                  dir="ltr"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  className="field"
                  style={{ textAlign: "left" }}
                  aria-invalid={Boolean(errors.password)}
                />
                {errors.password ? <p className="mt-1.5 text-[12px] text-danger">{errors.password}</p> : null}
              </div>

              <button type="submit" data-testid="login-submit" className="btn btn-primary btn-xl w-full">
                {tab === "signin" ? "تسجيل الدخول" : "إنشاء الحساب"}
                <Icon name="arrowLeft" className="h-[18px] w-[18px]" />
              </button>
            </form>

            <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
              نسخة معاينة: تبقى بياناتك ومحادثاتك على هذا الجهاز فقط، بلا خادم ولا مفاتيح API.
            </p>

            <div className="my-5 flex items-center gap-3 text-[11.5px] text-muted">
              <span className="h-px flex-1 bg-line" />
              أو
              <span className="h-px flex-1 bg-line" />
            </div>

            <button type="button" data-testid="login-guest" onClick={guest} className="btn btn-ghost w-full">
              <Icon name="user" className="h-4 w-4" />
              المتابعة كضيف
            </button>
          </div>
        </div>

        <footer className="px-6 pb-6 text-center text-[11px] text-muted sm:px-10">
          SIRYAN · الإصدار {APP_VERSION}
        </footer>
      </section>

      {/* اللوحة البصرية (تُخفى على الهاتف) */}
      <section
        className="relative hidden overflow-hidden bg-[#07130f] text-white lg:flex lg:w-[54%]"
        aria-hidden="true"
      >
        <div className="orb-anim absolute right-[-6rem] top-[-7rem] h-[420px] w-[420px] rounded-full bg-[#0f7a6b] opacity-70 blur-[90px]" />
        <div
          className="orb-anim absolute bottom-[-8rem] left-[-4rem] h-[380px] w-[380px] rounded-full bg-[#c08b2e] opacity-40 blur-[100px]"
          style={{ animationDelay: "-7s" }}
        />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
            backgroundSize: "64px 64px",
          }}
        />
        <div className="absolute left-[16%] top-[20%] h-[440px] w-[440px] rounded-full border border-white/10" />
        <div className="absolute left-[25%] top-[31%] h-[300px] w-[300px] rounded-full border border-white/10" />

        <div className="relative z-10 flex h-full w-full flex-col justify-between p-12 xl:p-16">
          <div className="flex items-center gap-3">
            <Logo className="h-10 w-10" rounded="rounded-[13px]" />
            <div className="leading-tight">
              <div className="text-[17px] font-semibold">سيريان</div>
              <div className="text-[10.5px] text-white/50" dir="ltr" style={{ textAlign: "right" }}>
                SIRYAN · {APP_VERSION}
              </div>
            </div>
          </div>

          <div className="max-w-[30rem]">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11.5px] text-white/80">
              <span className="h-1.5 w-1.5 rounded-full bg-[#3fc8b0]" />
              ثلاثة أوضاع داخل زر + واحد
            </div>
            <h2 className="mt-5 text-[40px] font-semibold leading-[1.2] tracking-tight xl:text-[46px]">
              محادثة واحدة.
              <br />
              كل أجهزتك.
            </h2>
            <p className="mt-4 max-w-[36ch] text-[14.5px] leading-relaxed text-white/65">
              من تخطيط المشروع إلى أوامر الكاميرا والمنبّه على هاتفك — بواجهة عربية هادئة، بلا قوائم مزدحمة ولا مفاتيح
              API.
            </p>
            <ul className="mt-8 space-y-3.5">
              {VISUAL_FEATURES.map((text) => (
                <li key={text} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-white/85">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#3fc8b0]/15 text-[#3fc8b0]">
                    <Icon name="check" className="h-3 w-3" />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-white/55">
            <span className="rounded-full border border-white/10 px-3 py-1">فوري</span>
            <span className="rounded-full border border-white/10 px-3 py-1">يعمل دون اتصال</span>
            <span className="rounded-full border border-white/10 px-3 py-1">عربي بالكامل</span>
          </div>
        </div>
      </section>
    </div>
  );
}
