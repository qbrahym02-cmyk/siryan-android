import type { ComponentType, SVGProps } from "react";
import type { Mode } from "../lib/types";

type P = SVGProps<SVGSVGElement>;

function S({ children, ...p }: P) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={20}
      height={20}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...p}
    >
      {children}
    </svg>
  );
}

/* ── الهوية ── */
export function Logo({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <span
      className={"inline-flex shrink-0 items-center justify-center rounded-[30%] shadow-[0_8px_22px_-8px_rgba(255,122,69,.75)] " + className}
      style={{
        width: size,
        height: size,
        background: "linear-gradient(140deg,#FFC98A 0%,#FF7A45 52%,#E0441C 100%)",
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" width={size} height={size} fill="none">
        <path d="M11 25.5c6.5-.8 11.4-5 14.6-11.8" stroke="#1B0B04" strokeWidth="2.9" strokeLinecap="round" opacity=".92" />
        <path d="M12.5 15.6c5.2.5 9.2 3.4 12.2 8.2" stroke="#1B0B04" strokeWidth="2.9" strokeLinecap="round" opacity=".5" />
        <circle cx="28.6" cy="11" r="2.5" fill="#1B0B04" opacity=".95" />
      </svg>
    </span>
  );
}

/* ── أيقونات الواجهة ── */
export const IconMenu = (p: P) => (
  <S {...p}>
    <path d="M4 7h16M4 12h16M4 17h10" />
  </S>
);
export const IconPanel = (p: P) => (
  <S {...p}>
    <rect x="3" y="4" width="18" height="16" rx="3.5" />
    <path d="M15.2 4v16" />
    <path d="M11.5 9.5 9 12l2.5 2.5" />
  </S>
);
export const IconPlus = (p: P) => (
  <S {...p}>
    <path d="M12 5v14M5 12h14" />
  </S>
);
export const IconArrowUp = (p: P) => (
  <S {...p}>
    <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
  </S>
);
export const IconArrowDown = (p: P) => (
  <S {...p}>
    <path d="M12 5v14M5.5 12.5 12 19l6.5-6.5" />
  </S>
);
export const IconArrowRight = (p: P) => (
  <S {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </S>
);
export const IconStop = (p: P) => (
  <S {...p}>
    <rect x="6.5" y="6.5" width="11" height="11" rx="2.5" fill="currentColor" stroke="none" />
  </S>
);
export const IconMic = (p: P) => (
  <S {...p}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6" />
  </S>
);
export const IconX = (p: P) => (
  <S {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </S>
);
export const IconCheck = (p: P) => (
  <S {...p}>
    <path d="M5 13l4 4L19 7" />
  </S>
);
export const IconCopy = (p: P) => (
  <S {...p}>
    <rect x="9" y="9" width="11" height="11" rx="2.5" />
    <path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15" />
  </S>
);
export const IconRefresh = (p: P) => (
  <S {...p}>
    <path d="M3.5 12a8.5 8.5 0 1 0 2.8-6.3" />
    <path d="M3.5 4.5v5h5" />
  </S>
);
export const IconSearch = (p: P) => (
  <S {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.6-3.6" />
  </S>
);
export const IconPin = (p: P) => (
  <S {...p}>
    <path d="M9 4h6l-.7 5.2L18 13H6l3.7-3.8z" />
    <path d="M12 13v7" />
  </S>
);
export const IconTrash = (p: P) => (
  <S {...p}>
    <path d="M4 7h16M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7" />
    <path d="M6.5 7 7.4 19a2 2 0 0 0 2 1.8h5.2a2 2 0 0 0 2-1.8L17.5 7" />
    <path d="M10.5 11v5.5M13.5 11v5.5" />
  </S>
);
export const IconPencil = (p: P) => (
  <S {...p}>
    <path d="M4 20h4L20 8l-4-4L4 16z" />
    <path d="m13.5 6.5 4 4" />
  </S>
);
export const IconMore = (p: P) => (
  <S {...p}>
    <circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
    <circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none" />
  </S>
);
export const IconSettings = (p: P) => (
  <S {...p}>
    <circle cx="12" cy="12" r="3.1" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 8.8 19a1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 8.8a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </S>
);
export const IconSparkles = (p: P) => (
  <S {...p}>
    <path d="m12 3 1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8z" />
    <path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" />
    <path d="M5 3v4M3 5h4" />
  </S>
);
export const IconGrid = (p: P) => (
  <S {...p}>
    <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
  </S>
);
export const IconDownload = (p: P) => (
  <S {...p}>
    <path d="M12 4v11M7 10.5 12 15.5l5-5M5 20h14" />
  </S>
);
export const IconSun = (p: P) => (
  <S {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" />
  </S>
);
export const IconMoon = (p: P) => (
  <S {...p}>
    <path d="M20.5 14.6A8.6 8.6 0 1 1 9.4 3.5a7 7 0 0 0 11.1 11.1z" />
  </S>
);
export const IconMonitor = (p: P) => (
  <S {...p}>
    <rect x="3" y="4" width="18" height="12.5" rx="2.5" />
    <path d="M8 20.5h8M12 16.5v4" />
  </S>
);
export const IconChevronDown = (p: P) => (
  <S {...p}>
    <path d="m6 9 6 6 6-6" />
  </S>
);
export const IconExternal = (p: P) => (
  <S {...p}>
    <path d="M14 4h6v6M20 4l-9 9" />
    <path d="M11 5H7.5A2.5 2.5 0 0 0 5 7.5v9A2.5 2.5 0 0 0 7.5 19h9a2.5 2.5 0 0 0 2.5-2.5V13" />
  </S>
);
export const IconShare = (p: P) => (
  <S {...p}>
    <path d="M12 15.5V4M8.2 7.6 12 3.8l3.8 3.8" />
    <path d="M5 13.5V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4.5" />
  </S>
);
export const IconPhone = (p: P) => (
  <S {...p}>
    <rect x="7" y="2.5" width="10" height="19" rx="2.6" />
    <path d="M11 18.4h2" />
    <path d="M10.2 5.4h3.6" />
  </S>
);
export const IconListChecks = (p: P) => (
  <S {...p}>
    <path d="M4 7h4.5M4 12h4.5M4 17h4.5" />
    <path d="m11.5 7 1.8 1.8L17 5.2M11.5 13H19M11.5 18H19" />
  </S>
);
export const IconAgent = (p: P) => (
  <S {...p}>
    <rect x="4" y="8" width="16" height="12" rx="4" />
    <path d="M12 8V5.2" />
    <circle cx="12" cy="4" r="1.2" fill="currentColor" stroke="none" />
    <circle cx="9.2" cy="14" r="1.05" fill="currentColor" stroke="none" />
    <circle cx="14.8" cy="14" r="1.05" fill="currentColor" stroke="none" />
    <path d="M9.5 17.3h5" />
  </S>
);
export const IconShield = (p: P) => (
  <S {...p}>
    <path d="M12 3l7 2.8v6c0 4.4-3 7.7-7 9-4-1.3-7-4.6-7-9v-6z" />
    <path d="m9 12 2.2 2.2L15 9.8" />
  </S>
);
export const IconPaperclip = (p: P) => (
  <S {...p}>
    <path d="M20 11.2l-8.4 8.3a5 5 0 0 1-7-7L13 4.2a3.5 3.5 0 0 1 5 5l-8.6 8.4a2 2 0 0 1-2.8-2.8L14 7.4" />
  </S>
);
export const IconFileText = (p: P) => (
  <S {...p}>
    <path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z" />
    <path d="M14 3v5h5M8.8 13h6.4M8.8 17h4.4" />
  </S>
);
export const IconLogOut = (p: P) => (
  <S {...p}>
    <path d="M14.5 4h3A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-3" />
    <path d="M9.5 8 5.5 12l4 4M5.5 12h9" />
  </S>
);
export const IconInfo = (p: P) => (
  <S {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5" />
    <circle cx="12" cy="7.8" r=".9" fill="currentColor" stroke="none" />
  </S>
);
export const IconUser = (p: P) => (
  <S {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4.5 20c1.4-3.6 4.2-5.5 7.5-5.5S18.1 16.4 19.5 20" />
  </S>
);
export const IconGlobe = (p: P) => (
  <S {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c3 3.6 3 14.4 0 18M12 3c-3 3.6-3 14.4 0 18" />
  </S>
);
export const IconClock = (p: P) => (
  <S {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5V12l3 2" />
  </S>
);
export const IconBolt = (p: P) => (
  <S {...p}>
    <path d="M13 2 4.5 13.5H10L9 22l8.5-11.5H12z" />
  </S>
);
export const IconVibrate = (p: P) => (
  <S {...p}>
    <rect x="8.5" y="4" width="7" height="16" rx="2" />
    <path d="M4 9.5v5M20 9.5v5" />
  </S>
);
export const IconVolume = (p: P) => (
  <S {...p}>
    <path d="M4 10v4h3l4 3.2V6.8L7 10z" />
    <path d="M14.8 9.2a4 4 0 0 1 0 5.6M17.2 6.8a7.5 7.5 0 0 1 0 10.4" />
  </S>
);
export const IconBattery = (p: P) => (
  <S {...p}>
    <rect x="2.5" y="8" width="16.5" height="8.5" rx="2.5" />
    <path d="M22 11v2.5" />
    <rect x="5.2" y="10.6" width="7" height="3.3" rx="1" fill="currentColor" stroke="none" />
  </S>
);
export const IconWifi = (p: P) => (
  <S {...p}>
    <path d="M4 9.2a12 12 0 0 1 16 0M7.2 12.6a7.4 7.4 0 0 1 9.6 0M10.4 16a2.6 2.6 0 0 1 3.2 0" />
    <circle cx="12" cy="19" r="1" fill="currentColor" stroke="none" />
  </S>
);
export const IconRocket = (p: P) => (
  <S {...p}>
    <path d="M12 3c3.5 2 5.5 5.6 5.5 9.6L14 16h-4l-3.5-3.4C6.5 8.6 8.5 5 12 3z" />
    <circle cx="12" cy="10" r="1.8" />
    <path d="M9 16c-1.5 1-2 3-2 4 1 0 3-.5 4-2M15 16c1.5 1 2 3 2 4-1 0-3-.5-4-2" />
  </S>
);
export const IconGlobe2 = IconGlobe;
export const IconEye = (p: P) => (
  <S {...p}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="2.6" />
  </S>
);

/* ── أوضاع المحادثة ── */
export const MODE_META: Record<
  Mode,
  {
    label: string;
    menuHint: string;
    placeholder: string;
    Icon: ComponentType<P>;
    chip: string;
    tile: string;
    dot: string;
  }
> = {
  agent: {
    label: "وكيل",
    menuHint: "ينفّذ المهمة خطوة بخطوة: يحلّل، يكتب الكود، ويراجع النتيجة.",
    placeholder: "اطلب مهمةً أو تحدّيًا ينفّذه سِريان…",
    Icon: IconAgent,
    chip: "border-agent/30 bg-agent/10 text-agent",
    tile: "bg-agent/12 text-agent",
    dot: "bg-agent",
  },
  plan: {
    label: "تخطيط",
    menuHint: "يبني خطة بمراحل وخطوات قابلة للتنفيذ قبل البدء.",
    placeholder: "ما الذي تريد أن نخطّط له؟",
    Icon: IconListChecks,
    chip: "border-plan/30 bg-plan/10 text-plan",
    tile: "bg-plan/12 text-plan",
    dot: "bg-plan",
  },
  phone: {
    label: "هاتف",
    menuHint: "يتحكّم بجهازك بعد موافقتك: تطبيقات، إعدادات، صوت…",
    placeholder: "اطلب إجراءً على هاتفك (مثال: افتح الكاميرا)…",
    Icon: IconPhone,
    chip: "border-phone/30 bg-phone/10 text-phone",
    tile: "bg-phone/12 text-phone",
    dot: "bg-phone",
  },
};

export const MODE_ORDER: Mode[] = ["agent", "plan", "phone"];

export function ModeIcon({ mode, className = "h-3.5 w-3.5" }: { mode: Mode; className?: string }) {
  const Icon = MODE_META[mode].Icon;
  return <Icon className={className} />;
}
