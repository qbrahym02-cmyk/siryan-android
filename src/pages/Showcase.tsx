import { useEffect, useState } from "react";
import { APP_CODENAME, APP_VERSION, DEFAULT_APK_URL, fetchRemoteVersion, openExternal } from "../lib/platform";
import type { UpdateInfo } from "../lib/types";
import {
  IconAgent,
  IconArrowRight,
  IconBolt,
  IconCheck,
  IconDownload,
  IconExternal,
  IconGrid,
  IconListChecks,
  IconPhone,
  IconRocket,
  IconShield,
  IconSparkles,
  IconX,
  Logo,
} from "../components/Icons";

import loginShot from "../assets/screens/login.jpg";
import welcomeShot from "../assets/screens/welcome.jpg";
import planShot from "../assets/screens/plan.jpg";
import agentShot from "../assets/screens/agent.jpg";
import phoneShot from "../assets/screens/phone.jpg";
import modesShot from "../assets/screens/modes.jpg";
import sidebarShot from "../assets/screens/sidebar.jpg";
import skillsShot from "../assets/screens/skills.jpg";
import settingsShot from "../assets/screens/settings.jpg";
import desktopShot from "../assets/screens/desktop.jpg";
import androidLogin from "../assets/screens/android-login.jpg";
import androidWelcome from "../assets/screens/android-welcome.jpg";
import androidModes from "../assets/screens/android-modes.jpg";

interface Shot {
  src: string;
  title: string;
  desc: string;
  wide?: boolean;
}

const SHOTS: Shot[] = [
  { src: loginShot, title: "تسجيل الدخول", desc: "دخول محلي بلا حسابات خارجية" },
  { src: welcomeShot, title: "بداية المحادثة", desc: "اقتراحات جاهزة لكل وضع" },
  { src: planShot, title: "وضع التخطيط", desc: "خطة بمراحل داخل المحادثة" },
  { src: agentShot, title: "وضع الوكيل", desc: "خطوات تنفيذ ظاهرة ثم كود وشرح" },
  { src: phoneShot, title: "وضع الهاتف", desc: "إجراء ينتظر موافقتك قبل التنفيذ" },
  { src: modesShot, title: "زر + والأوضاع", desc: "تخطيط · وكيل · هاتف" },
  { src: sidebarShot, title: "الشريط الجانبي", desc: "محادثات، بحث، تثبيت، ومهارات" },
  { src: skillsShot, title: "مكتبة المهارات", desc: "557 مهارة في 27 تصنيفًا" },
  { src: settingsShot, title: "الإعدادات", desc: "مظهر، حجم نص، تحديث عن بُعد" },
  { src: desktopShot, title: "على الشاشة الكبيرة", desc: "شريط ثابت ومساحة محادثة أوسع", wide: true },
];

/** لقطات حقيقية من تطبيق أندرويد على جهاز Android 14 (720×1280). */
const DEVICE_SHOTS: Shot[] = [
  { src: androidLogin, title: "الدخول على أندرويد", desc: "شاشة الدخول داخل التطبيق الأصلي" },
  { src: androidWelcome, title: "بدء المحادثة على أندرويد", desc: "WebView 118 · جهاز 720×1280" },
  { src: androidModes, title: "قائمة الأوضاع على أندرويد", desc: "زر + يفتح الأوضاع الثلاثة" },
];
const ALL_SHOTS: Shot[] = [...SHOTS, ...DEVICE_SHOTS];

const FEATURES = [
  {
    Icon: IconSparkles,
    title: "محادثة أنقى",
    desc: "شريط جانبي هادئ للمحادثات ومساحة مركّزة للكتابة. بلا شريط سفلي، بلا لوحة تحكّم فوري، وبلا صفحات زائدة.",
  },
  {
    Icon: IconListChecks,
    title: "زر + يجمع الأوضاع",
    desc: "تخطيط · وكيل · هاتف، من قائمة صغيرة واحدة بجانب صندوق الرسالة، مع شريحة تُظهر وضعك الحالي دائمًا.",
  },
  {
    Icon: IconBolt,
    title: "بطاقات حيّة داخل المحادثة",
    desc: "خطة بمراحل ومدة ومخرجات، خطوات تنفيذ تظهر تباعًا، وكود بزر نسخ — كلّها رسائل لا شاشات منفصلة.",
  },
  {
    Icon: IconPhone,
    title: "تحكّم حقيقي بهاتفك",
    desc: "افتح التطبيقات والروابط، ارفع الصوت، أضئ الفلاش، شارِك النصوص، واقرأ حالة الجهاز — بعد موافقتك الصريحة.",
  },
  {
    Icon: IconGrid,
    title: "557 مهارة جاهزة",
    desc: "مكتبة سيريان للمهارات مدمجة في التطبيق: ابحث، صنّف، وثبّت ما يخدم عملك، والمهارة المثبّتة تُشار إليها في الردود.",
  },
  {
    Icon: IconRocket,
    title: "تحديث عن بُعد بلا متجر",
    desc: "فحص تلقائي لملف الإصدار عند التشغيل والعودة للتطبيق، شريط تحديث داخل المحادثة، ورابط APK ثابت يتحدّث مع كل إصدار.",
  },
];

const MODES_INFO = [
  {
    Icon: IconListChecks,
    label: "تخطيط",
    tag: "قبل أن تكتب سطرًا",
    desc: "خطة على أربع مراحل، بمدة ومخرَج واضح لكل مرحلة، وزرّ «ابدأ التنفيذ» يحوّلك مباشرة إلى وضع الوكيل.",
    tone: "#c3a4ff",
  },
  {
    Icon: IconAgent,
    label: "وكيل",
    tag: "خطوات ظاهرة ثم نتيجة",
    desc: "يعرض ما فعله خطوة بخطوة، ثم يكتب الجواب النهائي: كودًا، تلخيصًا، شرحًا، أو خطة تنفيذ — بلا ادّعاء نجاح.",
    tone: "#6fc9f2",
  },
  {
    Icon: IconPhone,
    label: "هاتف",
    tag: "لا شيء يُنفَّذ دونك",
    desc: "تظهر بطاقة إجراء داخل المحادثة، تضغط «تنفيذ على الهاتف»، فينفّذ النظام ويعيد النتيجة إلى نفس الرسالة.",
    tone: "#63dfa6",
  },
];

const STEPS = [
  { n: "1", title: "يُنشر الإصدار", desc: "نحدّث ملف version.json على المستودع مع ملاحظات الإصدار." },
  { n: "2", title: "يفحص التطبيق تلقائيًا", desc: "عند التشغيل وكل عودة إلى التطبيق، يقرأ التطبيق الملف عبر جسر أندرويد." },
  { n: "3", title: "يظهر شريط التحديث", desc: "إن كان الرقم أحدث، يظهر شريط أعلى صندوق المحادثة، وزرّه يفتح تنزيل النسخة الجديدة." },
];

export default function Showcase() {
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  const [lightbox, setLightbox] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    fetchRemoteVersion().then((r) => {
      if (alive && r) setInfo(r);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowLeft") setLightbox((i) => (i === null ? i : (i + 1) % ALL_SHOTS.length));
      if (e.key === "ArrowRight") setLightbox((i) => (i === null ? i : (i - 1 + ALL_SHOTS.length) % ALL_SHOTS.length));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [lightbox]);

  const apkUrl = info?.apkUrl || DEFAULT_APK_URL;
  const version = info?.version || APP_VERSION;
  const notes = info?.notes || "";
  const size = info?.size;

  const go = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const back = () => {
    window.location.hash = "#/";
  };
  const active = lightbox !== null ? ALL_SHOTS[lightbox] : null;

  return (
    <div dir="rtl" className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#07080b] text-[#f5f2ec]">
      {/* خلفية الشفق */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[46rem]"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(52% 46% at 78% 0%, rgba(255,122,69,.24), transparent 70%)," +
            "radial-gradient(44% 40% at 12% 4%, rgba(118,110,255,.16), transparent 72%)," +
            "radial-gradient(40% 34% at 50% 24%, rgba(255,176,100,.08), transparent 72%)",
        }}
      />

      {/* الشريط العلوي */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.06] bg-[#07080b]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-5">
          <div className="flex items-center gap-2.5">
            <Logo size={30} />
            <div className="leading-none">
              <p className="text-[15px] font-bold leading-none">سِريان</p>
              <p className="mt-1 text-[8.5px] font-medium tracking-[0.22em] text-white/35" dir="ltr">
                SIRYAN
              </p>
            </div>
          </div>
          <nav className="ms-4 hidden items-center gap-1 md:flex" aria-label="أقسام الصفحة">
            {[
              ["features", "المزايا"],
              ["modes", "الأوضاع"],
              ["shots", "اللقطات"],
              ["download", "التحميل"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => go(id)}
                className="rounded-full px-3.5 py-2 text-[12.5px] font-medium text-white/60 transition hover:bg-white/[0.06] hover:text-white"
              >
                {label}
              </button>
            ))}
          </nav>
          <span className="flex-1" />
          <button
            type="button"
            onClick={back}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-[#ffb26b] via-[#ff7a45] to-[#e8502a] px-4 py-2 text-[12.5px] font-semibold text-[#1c0c04] shadow-[0_12px_28px_-14px_rgba(255,122,69,.9)] transition hover:brightness-110 active:scale-[.97]"
          >
            تجربة التطبيق
          </button>
        </div>
      </header>

      {/* البطل */}
      <section className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pb-16 pt-28 desk:grid-cols-[1.05fr_.95fr] desk:gap-8 desk:pb-24 desk:pt-36">
        <div className="relative z-10 text-center desk:text-start">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-white/65">
            <span className="h-1.5 w-1.5 rounded-full bg-[#63dfa6]" />
            الإصدار {version} «{info?.codename || APP_CODENAME}»
          </span>
          <h1 className="mt-6 text-[34px] font-bold leading-[1.3] tracking-tight desk:text-[56px] desk:leading-[1.18]">
            محادثة واحدة.
            <br />
            <span className="brand-text">كل شيء يتدفّق.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-[34rem] text-[14px] leading-[2] text-white/60 desk:mx-0 desk:text-[15.5px]">
            تطبيق سِريان للهاتف: مساحة محادثة هادئة بروح ChatGPT، ثلاثة أوضاع في زر <strong className="font-semibold text-white/85">+</strong>{" "}
            واحد — تخطيط، وكيل، وهاتف — وبطاقات تنفيذ حيّة تنتظر موافقتك قبل أن تلمس جهازك. بلا BYOK، بلا مفاتيح على
            الهاتف، وبلا شريط سفلي يسرق المساحة.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5 desk:justify-start">
            <button
              type="button"
              onClick={back}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-[#ffb26b] via-[#ff7a45] to-[#e8502a] px-5 py-3 text-[13.5px] font-semibold text-[#1c0c04] shadow-[0_16px_34px_-16px_rgba(255,122,69,.95)] transition hover:brightness-110 active:scale-[.97]"
            >
              <IconSparkles className="h-4 w-4" />
              تجربة التطبيق الآن
            </button>
            <button
              type="button"
              onClick={() => openExternal(apkUrl)}
              className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.03] px-5 py-3 text-[13.5px] font-medium text-white/90 transition hover:bg-white/[0.07] active:scale-[.97]"
            >
              <IconDownload className="h-4 w-4" />
              تحميل APK {size ? `· ${size}` : ""}
            </button>
          </div>

          <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11.5px] text-white/45 desk:justify-start">
            <li className="flex items-center gap-1.5">
              <IconCheck className="h-3.5 w-3.5 text-[#63dfa6]" /> 3 أوضاع في زر واحد
            </li>
            <li className="flex items-center gap-1.5">
              <IconCheck className="h-3.5 w-3.5 text-[#63dfa6]" /> 557 مهارة قابلة للتثبيت
            </li>
            <li className="flex items-center gap-1.5">
              <IconShield className="h-3.5 w-3.5 text-[#63dfa6]" /> 0 مفاتيح API على الجهاز
            </li>
          </ul>
        </div>

        {/* هاتف البطل */}
        <div className="relative mx-auto flex w-full max-w-[24rem] items-center justify-center desk:max-w-none">
          <div
            className="absolute inset-x-6 top-10 -z-0 h-[26rem] rounded-full opacity-70 blur-[80px]"
            aria-hidden="true"
            style={{ background: "linear-gradient(140deg, rgba(255,122,69,.55), rgba(120,110,255,.35))" }}
          />
          <div className="relative z-10 w-[15.5rem] rotate-[-2deg] desk:w-[17.5rem]">
            <div className="rounded-[2.3rem] border border-white/12 bg-white/[0.045] p-2 shadow-[0_60px_130px_-50px_rgba(0,0,0,.95)] backdrop-blur">
              <img
                src={planShot}
                alt="شاشة التخطيط في تطبيق سِريان"
                className="block w-full rounded-[1.95rem]"
                loading="eager"
              />
            </div>
            <div className="absolute -top-6 -end-8 hidden w-[8.6rem] rotate-[5deg] rounded-[1.6rem] border border-white/12 bg-[#0c0e14] p-1.5 shadow-[0_30px_70px_-30px_rgba(0,0,0,.95)] desk:block">
              <img src={modesShot} alt="قائمة الأوضاع من زر +" className="block w-full rounded-[1.2rem]" loading="lazy" />
              <p className="py-1.5 text-center text-[9.5px] text-white/55">الأوضاع من زر +</p>
            </div>
            <div className="absolute -bottom-7 -start-10 hidden w-[8.4rem] rotate-[-6deg] rounded-[1.6rem] border border-white/12 bg-[#0c0e14] p-1.5 shadow-[0_30px_70px_-30px_rgba(0,0,0,.95)] desk:block">
              <img src={phoneShot} alt="بطاقة تحكّم بالهاتف" className="block w-full rounded-[1.2rem]" loading="lazy" />
              <p className="py-1.5 text-center text-[9.5px] text-white/55">تحكّم بالهاتف</p>
            </div>
          </div>
        </div>
      </section>

      {/* المزايا */}
      <section id="features" className="relative mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-14 desk:py-20">
        <SectionHead
          eyebrow="لماذا سِريان؟"
          title="كل شيء محادثة."
          desc="لا شاشات متشعّبة ولا أزرار عائمة: طلب واحد، ووضع واحد، ومخرَج تراه وتوافق عليه داخل نفس الخيط."
        />
        <div className="mt-9 grid gap-3.5 desk:grid-cols-3">
          {FEATURES.map((f) => (
            <article
              key={f.title}
              className="group rounded-3xl border border-white/[0.075] bg-white/[0.022] p-5 transition-colors hover:border-[#ff7a45]/30 hover:bg-white/[0.035]"
            >
              <span className="grid h-10 w-10 place-items-center rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#ffb26b]/20 to-[#ff7a45]/10 text-[#ffb26b]">
                <f.Icon className="h-[19px] w-[19px]" />
              </span>
              <h3 className="mt-4 text-[15px] font-bold">{f.title}</h3>
              <p className="mt-2 text-[12.5px] leading-[1.95] text-white/55">{f.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* الأوضاع */}
      <section id="modes" className="relative mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-14 desk:py-16">
        <SectionHead eyebrow="ثلاثة أوضاع" title="زر + واحد… ووضعك واضح." desc="بدّل الوضع من القائمة الملاصقة لصندوق الكتابة. كل وضع يقول لك ما سيفعله قبل أن تفعله." />
        <div className="mt-9 grid gap-3.5 desk:grid-cols-3">
          {MODES_INFO.map((m) => (
            <article key={m.label} className="relative overflow-hidden rounded-3xl border border-white/[0.075] bg-white/[0.022] p-5">
              <div
                className="absolute -left-10 -top-16 h-40 w-40 rounded-full opacity-25 blur-3xl"
                aria-hidden="true"
                style={{ background: m.tone }}
              />
              <div className="relative flex items-center gap-2.5">
                <span
                  className="grid h-9 w-9 place-items-center rounded-xl border border-white/10"
                  style={{ background: m.tone + "1f", color: m.tone }}
                >
                  <m.Icon className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <p className="text-[14.5px] font-bold leading-none">وضع {m.label}</p>
                  <p className="mt-1.5 text-[10.5px]" style={{ color: m.tone }}>
                    {m.tag}
                  </p>
                </div>
              </div>
              <p className="relative mt-3.5 text-[12.5px] leading-[1.95] text-white/55">{m.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* اللقطات */}
      <section id="shots" className="relative mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-14 desk:py-20">
        <SectionHead
          eyebrow="من داخل التطبيق"
          title="لقطات حقيقية، لا صور تصميم."
          desc="التقطها التطبيق نفسه: هاتف 390×844 بوضع داكن، وشاشة مكتب 1440×900. اضغط أي لقطة لتكبيرها."
        />
        <div className="mt-9 grid grid-cols-2 gap-3.5 desk:grid-cols-3 desk:gap-5">
          {SHOTS.map((s, i) => (
            <figure key={s.title} className={s.wide ? "col-span-2 desk:col-span-3" : ""}>
              <button
                type="button"
                onClick={() => setLightbox(i)}
                aria-label={`تكبير لقطة: ${s.title}`}
                className="group block w-full overflow-hidden rounded-[1.4rem] border border-white/[0.08] bg-white/[0.025] p-1.5 text-start transition hover:border-[#ff7a45]/35 hover:bg-white/[0.04]"
              >
                <div className="overflow-hidden rounded-[1.05rem] bg-[#04050a]">
                  <img
                    src={s.src}
                    alt={`${s.title} — ${s.desc}`}
                    loading="lazy"
                    className="block w-full transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                </div>
              </button>
              <figcaption className="mt-2.5 px-1">
                <p className="text-[12.5px] font-semibold text-white/90">{s.title}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-white/45">{s.desc}</p>
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="mt-12">
          <h3 className="text-center text-[15px] font-bold desk:text-[17px]">ومن داخل تطبيق أندرويد فعلًا</h3>
          <p className="mx-auto mt-2 max-w-[32rem] text-center text-[12px] leading-relaxed text-white/45">
            هذه اللقطات مأخوذة من حزمة APK المثبّتة على جهاز Android 14 حقيقي (720×1280) أثناء العمل — لا من المتصفح.
          </p>
          <div className="mx-auto mt-6 grid max-w-[62rem] grid-cols-2 gap-3.5 desk:grid-cols-3 desk:gap-5">
            {DEVICE_SHOTS.map((s, i) => (
              <figure key={s.title} className={i === 2 ? "col-span-2 mx-auto w-full max-w-[19rem] desk:col-span-1 desk:max-w-none" : ""}>
                <button
                  type="button"
                  onClick={() => setLightbox(SHOTS.length + i)}
                  aria-label={`تكبير لقطة: ${s.title}`}
                  className="group block w-full overflow-hidden rounded-[1.4rem] border border-white/[0.08] bg-white/[0.025] p-1.5 text-start transition hover:border-[#ff7a45]/35 hover:bg-white/[0.04]"
                >
                  <div className="overflow-hidden rounded-[1.05rem] bg-[#04050a]">
                    <img
                      src={s.src}
                      alt={`${s.title} — ${s.desc}`}
                      loading="lazy"
                      className="block w-full transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                  </div>
                </button>
                <figcaption className="mt-2.5 px-1">
                  <p className="text-[12.5px] font-semibold text-white/90">{s.title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-white/45">{s.desc}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* التحميل */}
      <section id="download" className="relative mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-14 desk:py-20">
        <div className="relative overflow-hidden rounded-[2rem] border border-white/[0.09] bg-gradient-to-b from-white/[0.05] to-white/[0.015] p-6 desk:p-10">
          <div
            className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full opacity-30 blur-[90px]"
            aria-hidden="true"
            style={{ background: "linear-gradient(140deg, #ffb26b, #ff5a2a)" }}
          />
          <div className="relative grid gap-8 desk:grid-cols-[1.1fr_.9fr] desk:gap-12">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-white/65">
                <IconRocket className="h-3.5 w-3.5 text-[#ffb26b]" />
                الإصدار {version} «{info?.codename || APP_CODENAME}»
              </span>
              <h2 className="mt-4 text-[26px] font-bold leading-snug desk:text-[34px]">نزّل التطبيق وابدأ محادثتك الأولى.</h2>
              <p className="mt-3 max-w-[34rem] text-[13px] leading-[1.95] text-white/55">
                {notes ||
                  "تحديثات الواجهة والأوضاع وبطاقات التنفيذ تصل عبر شريط التحديث داخل التطبيق، ورابط التنزيل أدناه ثابت يتحدّث مع كل إصدار."}
              </p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => openExternal(apkUrl)}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-[#ffb26b] via-[#ff7a45] to-[#e8502a] px-5 py-3 text-[13px] font-semibold text-[#1c0c04] shadow-[0_16px_34px_-16px_rgba(255,122,69,.95)] transition hover:brightness-110 active:scale-[.97]"
                >
                  <IconDownload className="h-4 w-4" />
                  تحميل APK {size ? `· ${size}` : ""}
                </button>
                <button
                  type="button"
                  onClick={back}
                  className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.03] px-5 py-3 text-[13px] font-medium text-white/90 transition hover:bg-white/[0.07] active:scale-[.97]"
                >
                  <IconSparkles className="h-4 w-4" />
                  فتح النسخة الويب
                </button>
                <button
                  type="button"
                  onClick={() => openExternal("https://github.com/qbrahym02-cmyk/siryan-android/releases/tag/android-latest")}
                  className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-transparent px-5 py-3 text-[13px] font-medium text-white/70 transition hover:bg-white/[0.05] hover:text-white"
                >
                  <IconExternal className="h-4 w-4" />
                  صفحة الإصدارات
                </button>
              </div>
              <p className="mt-4 break-all font-mono text-[10px] leading-relaxed text-white/35" dir="ltr" style={{ textAlign: "right" }}>
                releases/download/android-latest/siryan-android.apk
              </p>
              <ul className="mt-6 grid gap-2.5 text-[12px] text-white/60 sm:grid-cols-2">
                {[
                  "أندرويد 7.0 أو أحدث",
                  "يعمل دون اتصال بعد التثبيت",
                  "تحديث عن بُعد من داخل التطبيق",
                  "بلا مفاتيح API على الجهاز",
                  "مكتبة 557 مهارة مدمجة",
                  "واجهة عربية RTL أصلًا",
                ].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <IconCheck className="h-3.5 w-3.5 shrink-0 text-[#63dfa6]" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="rounded-3xl border border-white/[0.08] bg-[#080a0f]/70 p-5">
                <h3 className="flex items-center gap-2 text-[13.5px] font-bold">
                  <IconRocket className="h-4 w-4 text-[#ffb26b]" />
                  كيف يصل التحديث إلى هاتفك؟
                </h3>
                <ol className="mt-4 space-y-3.5">
                  {STEPS.map((s) => (
                    <li key={s.n} className="flex gap-3">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-[11.5px] font-semibold text-[#ffb26b]">
                        {s.n}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-semibold text-white/90">{s.title}</p>
                        <p className="mt-1 text-[11.5px] leading-relaxed text-white/45">{s.desc}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <p className="mt-4 border-t border-white/[0.07] pt-3.5 text-[10.5px] leading-relaxed text-white/35">
                  التطبيق يقرأ النسخة والملاحظات من ملف <span dir="ltr" className="font-mono">version.json</span> المنشور في
                  المستودع. لا حاجة إلى متجر ولا إلى إعادة تثبيت يدوية.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* التذييل */}
      <footer className="relative mx-auto w-full max-w-6xl px-5 pb-10 pt-4">
        <div className="flex flex-col items-center justify-between gap-5 border-t border-white/[0.07] pt-7 desk:flex-row">
          <div className="flex items-center gap-2.5">
            <Logo size={28} />
            <div className="leading-none">
              <p className="text-[13px] font-bold leading-none">سِريان</p>
              <p className="mt-1 text-[10px] text-white/35">أسرع. أصفى. أذكى.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11.5px] text-white/45">
            <button type="button" className="transition hover:text-white" onClick={back}>
              التطبيق
            </button>
            <button type="button" className="transition hover:text-white" onClick={() => go("features")}>
              المزايا
            </button>
            <button type="button" className="transition hover:text-white" onClick={() => go("shots")}>
              اللقطات
            </button>
            <button type="button" className="transition hover:text-white" onClick={() => go("download")}>
              التحميل
            </button>
            <button
              type="button"
              className="transition hover:text-white"
              onClick={() => openExternal("https://github.com/qbrahym02-cmyk/siryan-android")}
            >
              المستودع
            </button>
          </div>
          <p className="text-[10.5px] text-white/30">صُنع بعناية · {new Date().getFullYear()} © سِريان</p>
        </div>
      </footer>

      {/* عارض اللقطات */}
      {active && lightbox !== null && (
        <div
          className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-black/88 p-4 backdrop-blur-sm desk:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={`لقطة: ${active.title}`}
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            aria-label="إغلاق"
            className="absolute end-4 top-4 grid h-10 w-10 place-items-center rounded-full border border-white/12 bg-white/[0.06] text-white/80 transition hover:bg-white/[0.12]"
            onClick={() => setLightbox(null)}
          >
            <IconX className="h-5 w-5" />
          </button>
          <img
            src={active.src}
            alt={`${active.title} — ${active.desc}`}
            className="max-h-[76dvh] w-auto max-w-full rounded-2xl border border-white/10 object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          <div className="mt-4 flex items-center gap-4" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              aria-label="اللقطة السابقة"
              className="grid h-10 w-10 place-items-center rounded-full border border-white/12 bg-white/[0.06] text-white/80 transition hover:bg-white/[0.12]"
              onClick={() => setLightbox((i) => (i === null ? i : (i - 1 + ALL_SHOTS.length) % ALL_SHOTS.length))}
            >
              <IconArrowRight className="h-4 w-4 rotate-180" />
            </button>
            <div className="text-center">
              <p className="text-[13px] font-semibold text-white/90">{active.title}</p>
              <p className="mt-0.5 text-[11px] text-white/45">
                {active.desc} · {lightbox + 1} / {ALL_SHOTS.length}
              </p>
            </div>
            <button
              type="button"
              aria-label="اللقطة التالية"
              className="grid h-10 w-10 place-items-center rounded-full border border-white/12 bg-white/[0.06] text-white/80 transition hover:bg-white/[0.12]"
              onClick={() => setLightbox((i) => (i === null ? i : (i + 1) % ALL_SHOTS.length))}
            >
              <IconArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SectionHead({ eyebrow, title, desc }: { eyebrow: string; title: string; desc: string }) {
  return (
    <div className="mx-auto max-w-[38rem] text-center">
      <p className="text-[11px] font-semibold tracking-[0.16em] text-[#ffb26b]">{eyebrow}</p>
      <h2 className="mt-2.5 text-[25px] font-bold leading-snug desk:text-[32px]">{title}</h2>
      <p className="mt-3 text-[13px] leading-[1.95] text-white/50">{desc}</p>
    </div>
  );
}

