import { useCallback, useEffect, useState } from "react";
import agentShot from "@/assets/screens/agent.jpg";
import darkShot from "@/assets/screens/dark.jpg";
import desktopShot from "@/assets/screens/desktop.jpg";
import loginShot from "@/assets/screens/login.jpg";
import modesShot from "@/assets/screens/modes.jpg";
import phoneShot from "@/assets/screens/phone.jpg";
import planShot from "@/assets/screens/plan.jpg";
import sidebarShot from "@/assets/screens/sidebar.jpg";
import skillsShot from "@/assets/screens/skills.jpg";
import welcomeShot from "@/assets/screens/welcome.jpg";
import { Icon, Logo, type IconName } from "@/components/Icons";
import { usePwaInstall } from "@/lib/pwa";
import { useApp } from "@/lib/store";
import { APP_VERSION } from "@/lib/update";

interface Shot {
  id: string;
  src: string;
  title: string;
  caption: string;
  tall?: boolean;
}

const SHOTS: Shot[] = [
  { id: "login", src: loginShot, title: "تسجيل الدخول", caption: "لوحة تعريفية أنيقة على سطح المكتب، ونموذج دخول بسيط على الهاتف.", tall: true },
  { id: "welcome", src: welcomeShot, title: "شاشة البداية", caption: "ترحيب هادئ واقتراحات جاهزة تُرسل مباشرةً بالأوضاع المناسبة." },
  { id: "modes", src: modesShot, title: "اختيار الوضع من زر +", caption: "قائمة صغيرة بثلاثة أوضاع: وكيل، تخطيط، وهاتف — داخل المحادثة." },
  { id: "agent", src: agentShot, title: "وضع الوكيل", caption: "ردّ منسّق مع كود ملوّن وبطاقة خطوات تنفيذ واقتراحات متابعة." },
  { id: "phone", src: phoneShot, title: "وضع الهاتف", caption: "أوامر الجهاز جاهزة خطوة بخطوة: الكاميرا، المنبّه، الإعدادات." },
  { id: "plan", src: planShot, title: "وضع التخطيط", caption: "خطة بمراحل وجدول زمني يُحسب تلقائيًا من مدة هدفك." },
  { id: "sidebar", src: sidebarShot, title: "الشريط الجانبي", caption: "المحادثات مجمّعة زمنيًا مع بحث فوري ومكتبة المهارات." },
  { id: "dark", src: darkShot, title: "الوضع الداكن", caption: "الواجهة نفسها بتباين مريح للعين ليلًا." },
  { id: "desktop", src: desktopShot, title: "سطح المكتب", caption: "الشريط الجانبي ثابت والمحادثة في العمود الأوسط — بلا شريط سفلي.", tall: true },
  { id: "skills", src: skillsShot, title: "مكتبة المهارات", caption: "عشر مهارات مدمجة تُفعّل وتُطفأ بنقرة، وتعمل دون اتصال." },
];

const FEATURES: { icon: IconName; title: string; text: string; tag: string }[] = [
  {
    icon: "bot",
    title: "واجهة محادثة خالصة",
    text: "شريط جانبي هادئ للمحادثات، ومساحة محادثة واحدة تشبه ChatGPT — بلا شريط سفلي ولا قوائم متفرّعة.",
    tag: "الواجهة",
  },
  {
    icon: "plus",
    title: "ثلاثة أوضاع داخل زر +",
    text: "وكيل للأكواد والنصوص، تخطيط للمشاريع، وهاتف للتحكّم بجهازك — تختار الوضع من نفس زر الإرسال.",
    tag: "الأوضاع",
  },
  {
    icon: "bolt",
    title: "مكتبة مهارات مدمجة",
    text: "عشر مهارات جاهزة تعمل دون اتصال: التحكّم بالهاتف، كتابة الأكواد، التخطيط، التلخيص وغيرها.",
    tag: "المهارات",
  },
  {
    icon: "phone",
    title: "تحكّم كامل بالهاتف",
    text: "الكاميرا، المنبّه، واتساب، والإعدادات — أوامر جهاز جاهزة للتنفيذ، بديلًا عن الصفحة والتحكّم الفوري المحذوفين.",
    tag: "الجهاز",
  },
  {
    icon: "shield",
    title: "بلا BYOK",
    text: "لا حقول مفاتيح API ولا تخزين أسرار على الجهاز. اربط خدمتك عبر عنوان واحد إن أردت الردود الكاملة.",
    tag: "الخصوصية",
  },
  {
    icon: "sun",
    title: "مظهر داكن وفاتح",
    text: "ثلاثة خيارات للمظهر تتبع النظام أو تُثبَّت يدويًا، مع تصميم عربي أولًا RTL وخط مضمّن يعمل دون اتصال.",
    tag: "التصميم",
  },
  {
    icon: "download",
    title: "تحديث يصل عن بُعد",
    text: "التطبيق يقرأ ملف الإصدار عند التشغيل ويُظهر إشعار تحديث فور نشر نسخة أحدث — دون إعادة تثبيت.",
    tag: "التحديثات",
  },
  {
    icon: "gallery",
    title: "نسخة ويب و PWA",
    text: "نفس التطبيق يعمل في المتصفح ويمكن إضافته إلى الشاشة الرئيسية على أندرويد، ويتكيّف مع كل المقاسات.",
    tag: "التوافق",
  },
];

const FAQ: { q: string; a: string }[] = [
  {
    q: "ما الفرق بين الأوضاع الثلاثة؟",
    a: "وضع «وكيل» يكتب الأكواد والنصوص ويشرحها، و«تخطيط» يفكّك هدفك إلى مراحل بجدول زمني، و«هاتف» يجهّز أوامر جهازك. تختار الوضع من زر + الملاصق لصندوق المحادثة، ويبقى محفوظًا لرسائلك التالية.",
  },
  {
    q: "هل تُخزَّن محادثاتي على خادم؟",
    a: "لا. في نسخة المعاينة تبقى المحادثات والمهارات والإعدادات في متصفح جهازك فقط. عند ربط خدمة سيريان من الإعدادات تُرسل الرسائل إلى العنوان الذي تحدّده أنت.",
  },
  {
    q: "كيف يتحكّم التطبيق بهاتفي؟",
    a: "وضع «هاتف» يحوّل طلبك إلى إجراءات جاهزة (فتح الكاميرا، إنشاء منبّه، تجهيز رسالة…) وتُعرض كبطاقة خطوات. التنفيذ الفعلي على أندرويد يتم عبر جسر سيريان بعد منح الأذونات المطلوبة.",
  },
  {
    q: "كيف تصلني التحديثات؟",
    a: "عند التشغيل يقرأ التطبيق ملف version.json المنشور بجانبه. إن كان الإصدار المنشور أحدث من نسختك ظهر إشعار بتحديث مع رابط التحميل. كما يتحدّث رابط آخر إصدار في هذه الصفحة تلقائيًا.",
  },
];

function assetBase(): string {
  if (typeof window === "undefined") return "./";
  return /\/showcase(\/index\.html)?\/?$/.test(window.location.pathname) ? "../" : "./";
}

function resolveUrl(url: string | undefined, base: string): string {
  if (!url) return "";
  if (/^(https?:)?\//.test(url)) return url;
  return base + url.replace(/^\.\//, "");
}

function formatDate(value: string | undefined): string {
  if (!value) return "";
  const date = new Date(value.length <= 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { day: "numeric", month: "long", year: "numeric" }).format(date);
  } catch {
    return value;
  }
}

interface RemoteInfo {
  version?: string;
  notes?: string;
  updatedAt?: string;
  url?: string;
  android?: { url?: string; release?: string; published?: boolean; size?: string };
  web?: { url?: string };
  source?: string;
}

export default function Showcase() {
  const { resolvedTheme, updateSettings, toast } = useApp();
  const { canInstall, standalone, install } = usePwaInstall();
  const base = assetBase();
  const [info, setInfo] = useState<RemoteInfo | null>(null);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`${base}version.json?ts=${Date.now()}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as RemoteInfo & { apps?: RemoteInfo["android"] };
        if (cancelled) return;
        if (data.android === undefined && data.apps) data.android = data.apps;
        setInfo(data);
      } catch {
        /* يبقى المحتوى الاحتياطي */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [base]);

  const version = info?.version || APP_VERSION;
  const notes = info?.notes || "واجهة محادثة جديدة بالكامل: أوضاع تخطيط/وكيل/هاتف داخل زر +، مكتبة مهارات، وضع داكن.";
  const updated = formatDate(info?.updatedAt) || "ديسمبر 2026";
  const apkUrl = info?.android?.release || resolveUrl(info?.android?.url, base);
  const apkPublished = Boolean(info?.android?.published && apkUrl);
  const webUrl = resolveUrl(info?.web?.url || "./", base);
  const sourceUrl = info?.source || "";

  const close = useCallback(() => setActive(null), []);
  const step = useCallback((dir: number) => {
    setActive((current) => (current === null ? current : (current + dir + SHOTS.length) % SHOTS.length));
  }, []);

  useEffect(() => {
    if (active === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      if (event.key === "ArrowLeft") step(1);
      if (event.key === "ArrowRight") step(-1);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [active, close, step]);

  function toggleTheme() {
    updateSettings({ theme: resolvedTheme === "dark" ? "light" : "dark" });
  }

  function scrollTo(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="min-h-dvh bg-bg text-ink" data-testid="showcase">
      {/* ---------- الرأس ---------- */}
      <header className="sticky top-0 z-40 border-b border-line/70 bg-bg/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1120px] items-center gap-3 px-5 sm:px-8">
          <a href="#/" className="flex items-center gap-2.5">
            <Logo className="h-9 w-9" rounded="rounded-[12px]" />
            <span className="leading-tight">
              <span className="block text-[15px] font-semibold tracking-tight">سيريان</span>
              <span className="block text-[10px] text-muted" dir="ltr" style={{ textAlign: "right" }}>
                SIRYAN · {version}
              </span>
            </span>
          </a>
          <nav className="mx-4 hidden flex-1 items-center justify-center gap-1 md:flex" aria-label="أقسام الصفحة">
            {[
              ["features", "المميزات"],
              ["gallery", "المعرض"],
              ["download", "التحميل"],
              ["faq", "الأسئلة"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => scrollTo(id)}
                className="rounded-full px-3.5 py-1.5 text-[13px] text-muted transition-colors hover:bg-surface2 hover:text-ink"
              >
                {label}
              </button>
            ))}
          </nav>
          <div className="flex-1 md:hidden" />
          <button
            type="button"
            onClick={toggleTheme}
            className="icon-btn"
            aria-label={resolvedTheme === "dark" ? "التبديل إلى المظهر الفاتح" : "التبديل إلى المظهر الداكن"}
            title="تبديل المظهر"
          >
            <Icon name={resolvedTheme === "dark" ? "sun" : "moon"} />
          </button>
          <a href="#/" className="btn btn-primary hidden px-4 py-2 text-[13px] sm:inline-flex">
            فتح التطبيق
            <Icon name="arrowLeft" className="h-4 w-4" />
          </a>
        </div>
      </header>

      {/* ---------- البطل ---------- */}
      <section className="relative overflow-hidden">
        <div className="orb-anim pointer-events-none absolute -top-32 start-[-10%] h-[380px] w-[380px] rounded-full bg-accent opacity-[0.16] blur-[110px]" />
        <div
          className="orb-anim pointer-events-none absolute -bottom-24 end-[-8%] h-[340px] w-[340px] rounded-full bg-gold opacity-[0.14] blur-[110px]"
          style={{ animationDelay: "-8s" }}
        />
        <div className="relative mx-auto grid w-full max-w-[1120px] items-center gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3 py-1.5 text-[11.5px] text-muted">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
              </span>
              الإصدار {version} · Aurora
            </span>
            <h1 className="mt-5 text-[34px] font-semibold leading-[1.2] tracking-tight sm:text-[48px]">
              محادثة واحدة.
              <br />
              <span className="text-accent">كل أجهزتك.</span>
            </h1>
            <p className="mt-5 max-w-[52ch] text-[15px] leading-relaxed text-muted sm:text-[16.5px]">
              سيريان مساعد ذكي عربي بواجهة محادثة خالصة تشبه ChatGPT: شريط جانبي هادئ، وثلاثة أوضاع — وكيل، تخطيط،
              وهاتف — تختارها من زر <span className="font-semibold text-ink">+</span> ملاصق لصندوق الرسالة. بلا شريط
              سفلي، بلا تحكّم فوري، وبلا مفاتيح API.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a href="#/" className="btn btn-primary btn-xl" data-testid="hero-open">
                افتح التطبيق الآن
                <Icon name="arrowLeft" className="h-[18px] w-[18px]" />
              </a>
              {apkPublished ? (
                <a
                  href={apkUrl}
                  download
                  className="btn btn-ghost btn-xl"
                  data-testid="hero-download"
                >
                  <Icon name="download" className="h-[18px] w-[18px]" />
                  تحميل APK
                </a>
              ) : (
                <button type="button" onClick={() => scrollTo("download")} className="btn btn-ghost btn-xl">
                  <Icon name="download" className="h-[18px] w-[18px]" />
                  خيارات التحميل
                </button>
              )}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="check" className="h-3.5 w-3.5 text-accent" />
                {SHOTS.length} لقطات حقيقية من التطبيق
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="check" className="h-3.5 w-3.5 text-accent" />
                آخر تحديث: {updated}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="check" className="h-3.5 w-3.5 text-accent" />
                يعمل دون اتصال
              </span>
            </div>
          </div>

          {/* هاتف بعرض الواجهة */}
          <div className="relative mx-auto w-[268px] sm:w-[308px] lg:w-[330px]">
            <div className="absolute -inset-x-10 -inset-y-8 rounded-full bg-accent/20 blur-3xl" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setActive(1)}
              className="relative block w-full cursor-zoom-in"
              aria-label="عرض لقطة شاشة البداية بالحجم الكامل"
            >
              <span className="block rounded-[2.6rem] border border-white/10 bg-[#0b1112] p-2 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.75)]">
                <span className="block overflow-hidden rounded-[2.1rem]">
                  <img src={welcomeShot} alt="شاشة البداية في تطبيق سيريان" className="block w-full" />
                </span>
              </span>
              <span className="absolute -end-3 -top-3 rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] font-medium shadow-lg sm:-end-6">
                ثلاث أوضاع في زر + واحد
              </span>
            </button>
            <div className="absolute -bottom-10 -start-6 hidden w-[168px] -rotate-[5deg] lg:block" aria-hidden="true">
              <span className="block rounded-[1.9rem] border border-white/10 bg-[#0b1112] p-1.5 shadow-2xl">
                <span className="block overflow-hidden rounded-[1.5rem]">
                  <img src={modesShot} alt="" className="block w-full" />
                </span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- شريط الأرقام ---------- */}
      <section className="border-y border-line/70 bg-surface/50">
        <div className="mx-auto grid w-full max-w-[1120px] grid-cols-2 gap-px overflow-hidden px-5 py-6 sm:grid-cols-4 sm:px-8">
          {[
            ["3", "أوضاع محادثة"],
            ["10", "مهارات مدمجة"],
            ["0", "مفاتيح API على الجهاز"],
            [String(SHOTS.length), "لقطات من الواجهة"],
          ].map(([value, label]) => (
            <div key={label} className="px-3 py-2 text-center sm:py-1">
              <div className="text-[24px] font-semibold leading-tight tracking-tight sm:text-[28px]">{value}</div>
              <div className="mt-1 text-[11.5px] text-muted">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- المميزات ---------- */}
      <section id="features" className="mx-auto w-full max-w-[1120px] scroll-mt-20 px-5 py-16 sm:px-8 sm:py-20">
        <div className="max-w-[62ch]">
          <span className="text-[11.5px] font-medium tracking-wide text-accent">المميزات</span>
          <h2 className="mt-2 text-[26px] font-semibold leading-tight tracking-tight sm:text-[33px]">
            كل ما تحتاجه… في محادثة واحدة
          </h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-muted">
            أُعيد بناء التطبيق من الصفر: حُذفت الصفحات الزائدة والتحكّم الفوري والوصول السريع وشريط التنقّل السفلي،
            وبقيت المحادثة هي الواجهة — مع أوضاع ومهارات تظهر حيث تحتاجها فقط.
          </p>
        </div>

        <div className="mt-9 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4" data-testid="showcase-features">
          {FEATURES.map((feature) => (
            <article
              key={feature.title}
              className="group flex flex-col rounded-3xl border border-line bg-surface/70 p-5 transition hover:border-accent/40 hover:bg-surface hover:shadow-[0_22px_50px_-36px_rgba(0,0,0,0.6)]"
            >
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-accent-soft text-accent transition-colors group-hover:bg-accent group-hover:text-accent-fg">
                <Icon name={feature.icon} />
              </span>
              <span className="mt-3.5 text-[10.5px] font-medium text-muted">{feature.tag}</span>
              <h3 className="mt-1 text-[15.5px] font-semibold leading-snug">{feature.title}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">{feature.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ---------- المعرض ---------- */}
      <section id="gallery" className="scroll-mt-20 border-y border-line/70 bg-surface/40 py-16 sm:py-20">
        <div className="mx-auto w-full max-w-[1120px] px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-[56ch]">
              <span className="text-[11.5px] font-medium tracking-wide text-accent">المعرض</span>
              <h2 className="mt-2 text-[26px] font-semibold leading-tight tracking-tight sm:text-[33px]">
                صور حقيقية من داخل التطبيق
              </h2>
              <p className="mt-3 text-[14.5px] leading-relaxed text-muted">
                كل اللقطات التُقطت آليًا من نسخة التطبيق الفعلية — محادثات حقيقية، أوضاع حقيقية، بلا تعديل. اضغط أي لقطة
                لعرضها بالحجم الكامل.
              </p>
            </div>
            <span className="chip">
              <Icon name="gallery" className="h-3 w-3" />
              {SHOTS.length} لقطات
            </span>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" data-testid="showcase-gallery">
            {SHOTS.map((shot, index) => (
              <button
                key={shot.id}
                type="button"
                onClick={() => setActive(index)}
                className={`group overflow-hidden rounded-3xl border border-line bg-surface text-start transition hover:border-accent/40 hover:shadow-[0_24px_50px_-34px_rgba(0,0,0,0.65)] ${
                  shot.tall ? "col-span-2" : "col-span-1"
                }`}
                data-testid={`shot-${shot.id}`}
                aria-label={`عرض لقطة ${shot.title}`}
              >
                <span className={`block overflow-hidden bg-surface2 ${shot.tall ? "aspect-[16/10]" : "aspect-[9/16]"}`}>
                  <img
                    src={shot.src}
                    alt={`لقطة من واجهة سيريان: ${shot.title}`}
                    loading="lazy"
                    className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${
                      shot.tall ? "object-center" : "object-top"
                    }`}
                  />
                </span>
                <span className="flex items-center gap-2 px-3.5 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-medium">{shot.title}</span>
                    <span className="mt-0.5 line-clamp-2 block text-[11px] leading-snug text-muted">{shot.caption}</span>
                  </span>
                  <Icon name="external" className="h-3.5 w-3.5 shrink-0 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- التحميل ---------- */}
      <section id="download" className="mx-auto w-full max-w-[1120px] scroll-mt-20 px-5 py-16 sm:px-8 sm:py-20">
        <div className="max-w-[60ch]">
          <span className="text-[11.5px] font-medium tracking-wide text-accent">التحميل</span>
          <h2 className="mt-2 text-[26px] font-semibold leading-tight tracking-tight sm:text-[33px]">
            جرّب سيريان الآن
          </h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-muted">
            النسخة الويب جاهزة للاستخدام الفوري، ويمكن تثبيتها على شاشة أندرويد الرئيسية كتطبيق. حزمة APK تُبنى آليًا
            من المستودع نفسه وتُضاف روابطها هنا فور نشرها.
          </p>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          {/* بطاقة أندرويد */}
          <article className="flex flex-col rounded-3xl border border-line bg-surface p-6">
            <div className="flex items-start gap-3.5">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent">
                <Icon name="phone" className="h-6 w-6" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-[16.5px] font-semibold">تطبيق أندرويد</h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                  حزمة APK مبنية من كود المشروع عبر GitHub Actions، بنفس واجهة المحادثة هذه.
                </p>
              </div>
              <span className="chip shrink-0">{apkPublished ? "جاهز" : "قيد التجهيز"}</span>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              {apkPublished ? (
                <a href={apkUrl} download className="btn btn-primary btn-xl" data-testid="download-apk">
                  <Icon name="download" className="h-[18px] w-[18px]" />
                  تحميل APK
                  {info?.android?.size ? <span className="text-[11.5px] opacity-80">({info.android.size})</span> : null}
                </a>
              ) : (
                <button type="button" className="btn btn-primary btn-xl cursor-not-allowed opacity-60" disabled data-testid="download-apk-pending">
                  <Icon name="download" className="h-[18px] w-[18px]" />
                  رابط APK قيد التجهيز
                </button>
              )}
              {sourceUrl ? (
                <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-xl">
                  <Icon name="code" className="h-[18px] w-[18px]" />
                  كود المشروع
                </a>
              ) : null}
            </div>

            <ul className="mt-5 space-y-2.5 text-[12.5px] leading-relaxed text-muted">
              {[
                "واجهة محادثة كاملة: شريط جانبي + أوضاع داخل زر +.",
                "وضع «هاتف» لتجهيز أوامر الجهاز بعد منح الأذونات.",
                "تحديث عن بُعد: إشعار فوري عند نشر إصدار أحدث.",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <Icon name="check" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                  {line}
                </li>
              ))}
            </ul>

            {apkPublished ? (
              <p className="mt-5 flex items-start gap-2 rounded-2xl bg-accent-soft/60 px-3.5 py-3 text-[11.5px] leading-relaxed text-accent">
                <Icon name="shield" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  الحزمة مبنية آليًا من الفرع <code dir="ltr">main</code> عبر GitHub Actions. رابط التحميل أعلاه يُقرأ
                  من <code dir="ltr">version.json</code>، لذا يتحدّث تلقائيًا مع كل إصدار جديد دون تعديل هذه الصفحة.
                </span>
              </p>
            ) : (
              <p className="mt-5 flex items-start gap-2 rounded-2xl bg-surface2/70 px-3.5 py-3 text-[11.5px] leading-relaxed text-muted">
                <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  لم تُنشر حزمة APK بعد. يبنيها المستودع تلقائيًا عبر GitHub Actions، وسيظهر زر التحميل أعلاه فور
                  توفّرها دون أي تغيير في هذه الصفحة.
                </span>
              </p>
            )}
          </article>

          {/* بطاقة الويب + التحديثات */}
          <div className="flex flex-col gap-4">
            <article className="flex flex-col rounded-3xl border border-line bg-surface p-6">
              <div className="flex items-start gap-3.5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent">
                  <Icon name="globe" className="h-6 w-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-[16.5px] font-semibold">النسخة الويب و PWA</h3>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                    تعمل في أي متصفح حديث، وتُثبَّت على شاشة أندرويد الرئيسية بنقرة واحدة.
                  </p>
                </div>
                <span className="chip shrink-0">جاهز الآن</span>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <a href={webUrl} className="btn btn-soft btn-xl" data-testid="download-web">
                  <Icon name="external" className="h-[18px] w-[18px]" />
                  افتح التطبيق
                </a>
                {canInstall && !standalone ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-xl"
                    data-testid="install-pwa"
                    onClick={async () => {
                      const accepted = await install();
                      toast(accepted ? "تم تثبيت سيريان على جهازك" : "أُلغيت عملية التثبيت");
                    }}
                  >
                    <Icon name="download" className="h-[18px] w-[18px]" />
                    تثبيت التطبيق
                  </button>
                ) : null}
              </div>
              {standalone ? (
                <p className="mt-4 flex items-start gap-2 rounded-2xl bg-accent-soft/60 px-3.5 py-3 text-[11.5px] leading-relaxed text-accent">
                  <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>أنت تستخدم النسخة المثبّتة بالفعل — ستفتح سيريان كتطبيق مستقل.</span>
                </p>
              ) : (
                <ol className="mt-5 space-y-2 text-[12.5px] leading-relaxed text-muted">
                  {["افتح الرابط في Chrome على أندرويد.", "اضغط قائمة المتصفح ⋮ ثم «إضافة إلى الشاشة الرئيسية».", "أكّد الإضافة — سيظهر سيريان كتطبيق مستقل."].map(
                    (stepText, index) => (
                      <li key={stepText} className="flex items-start gap-2.5">
                        <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent-soft text-[10.5px] font-semibold text-accent">
                          {index + 1}
                        </span>
                        {stepText}
                      </li>
                    ),
                  )}
                </ol>
              )}
            </article>

            <article className="rounded-3xl border border-line bg-surface p-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[15.5px] font-semibold">آخر إصدار</h3>
                <span className="chip" dir="ltr">
                  v{version}
                </span>
              </div>
              <p className="mt-1.5 text-[11.5px] text-muted">نُشر في {updated}</p>
              <p className="mt-3 text-[12.5px] leading-relaxed text-muted">{notes}</p>
              <div className="mt-4 flex items-start gap-2 rounded-2xl bg-accent-soft/60 px-3.5 py-3 text-[11.5px] leading-relaxed text-accent">
                <Icon name="refresh" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  تحديث عن بُعد: يفحص التطبيق ملف <code dir="ltr">version.json</code> عند التشغيل، ويُظهر إشعار تحديث
                  للمستخدمين فور نشر إصدار أحدث.
                </span>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ---------- الأسئلة ---------- */}
      <section id="faq" className="scroll-mt-20 border-t border-line/70 bg-surface/40 py-16 sm:py-20">
        <div className="mx-auto w-full max-w-[820px] px-5 sm:px-8">
          <span className="text-[11.5px] font-medium tracking-wide text-accent">الأسئلة الشائعة</span>
          <h2 className="mt-2 text-[26px] font-semibold leading-tight tracking-tight sm:text-[33px]">أسئلة وأجوبة</h2>
          <div className="mt-7 space-y-2.5" data-testid="showcase-faq">
            {FAQ.map((item, index) => (
              <details
                key={item.q}
                open={index === 0}
                className="group rounded-2xl border border-line bg-surface px-5 py-4 open:border-accent/40"
              >
                <summary className="flex cursor-pointer list-none items-center gap-3 text-[14px] font-medium">
                  <span className="flex-1">{item.q}</span>
                  <Icon name="chevronDown" className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-[13px] leading-relaxed text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- التذييل ---------- */}
      <footer className="border-t border-line/70">
        <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Logo className="h-10 w-10" rounded="rounded-[13px]" />
            <div>
              <div className="text-[14.5px] font-semibold">سيريان</div>
              <div className="text-[11.5px] text-muted">محادثة واحدة، كل أجهزتك.</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-muted">
            <a href="#/" className="transition-colors hover:text-accent">
              فتح التطبيق
            </a>
            <button type="button" onClick={() => scrollTo("gallery")} className="transition-colors hover:text-accent">
              المعرض
            </button>
            <button type="button" onClick={() => scrollTo("download")} className="transition-colors hover:text-accent">
              التحميل
            </button>
            <a href="#/showcase" className="transition-colors hover:text-accent">
              رابط الصفحة
            </a>
            {sourceUrl ? (
              <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-accent">
                GitHub
              </a>
            ) : null}
          </div>
        </div>
        <div className="border-t border-line/70 px-5 py-5 text-center text-[11.5px] text-muted sm:px-8">
          © 2026 سيريان — الإصدار {version}. صُمّم وطُوّر بواجهة عربية أولًا.
        </div>
      </footer>

      {/* ---------- عارض اللقطات ---------- */}
      {active !== null ? (
        <div
          className="fixed inset-0 z-[80] flex flex-col bg-black/90 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`لقطة ${SHOTS[active].title}`}
          data-testid="lightbox"
        >
          <div className="flex items-center gap-3 px-4 py-3 text-white/90 sm:px-6">
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-medium">{SHOTS[active].title}</div>
              <div className="truncate text-[11.5px] text-white/55">
                اللقطة {active + 1} من {SHOTS.length}
              </div>
            </div>
            <button
              type="button"
              onClick={close}
              className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
              aria-label="إغلاق العارض"
              data-testid="lightbox-close"
            >
              <Icon name="x" />
            </button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 pb-2 sm:px-8" onClick={close}>
            <img
              src={SHOTS[active].src}
              alt={`لقطة من واجهة سيريان: ${SHOTS[active].title}`}
              onClick={(event) => event.stopPropagation()}
              className="anim-pop max-h-full max-w-full rounded-2xl border border-white/10 object-contain shadow-2xl"
            />
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                step(-1);
              }}
              className="absolute start-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/25 sm:start-5"
              aria-label="اللقطة السابقة"
            >
              <Icon name="chevronRight" />
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                step(1);
              }}
              className="absolute end-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/25 sm:end-5"
              aria-label="اللقطة التالية"
            >
              <Icon name="chevronLeft" />
            </button>
          </div>
          <p className="px-6 pb-5 text-center text-[12.5px] leading-relaxed text-white/70">{SHOTS[active].caption}</p>
        </div>
      ) : null}
    </div>
  );
}
