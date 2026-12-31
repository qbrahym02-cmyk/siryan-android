import type { ReactNode, SVGProps } from "react";

export type IconName =
  | "plus"
  | "x"
  | "menu"
  | "panel"
  | "search"
  | "arrowUp"
  | "arrowDown"
  | "arrowLeft"
  | "arrowRight"
  | "stop"
  | "copy"
  | "refresh"
  | "trash"
  | "edit"
  | "check"
  | "chevronDown"
  | "chevronLeft"
  | "chevronRight"
  | "external"
  | "sun"
  | "moon"
  | "monitor"
  | "sliders"
  | "user"
  | "bot"
  | "phone"
  | "clipboard"
  | "bolt"
  | "code"
  | "translate"
  | "doc"
  | "globe"
  | "repeat"
  | "logout"
  | "info"
  | "download"
  | "gallery"
  | "lock"
  | "shield"
  | "spark"
  | "chart";

const PATHS: Record<IconName, ReactNode> = {
  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  x: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </>
  ),
  menu: (
    <>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </>
  ),
  panel: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="3.5" />
      <path d="M15 4v16" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.2-3.2" />
    </>
  ),
  arrowUp: (
    <>
      <path d="M12 19V5" />
      <path d="M6 11l6-6 6 6" />
    </>
  ),
  arrowDown: (
    <>
      <path d="M12 5v14" />
      <path d="M6 13l6 6 6-6" />
    </>
  ),
  arrowLeft: (
    <>
      <path d="M19 12H5" />
      <path d="M11 6l-6 6 6 6" />
    </>
  ),
  arrowRight: (
    <>
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </>
  ),
  stop: <rect x="6.5" y="6.5" width="11" height="11" rx="2.6" fill="currentColor" stroke="none" />,
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2.5" />
      <path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 11a8 8 0 0 0-14.2-4.6L4 8" />
      <path d="M4 4v4h4" />
      <path d="M4 13a8 8 0 0 0 14.2 4.6L20 16" />
      <path d="M20 20v-4h-4" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16" />
      <path d="M9.5 7V4.8h5V7" />
      <path d="M6.2 7l1 12.3h9.6L17.8 7" />
      <path d="M10 11v5" />
      <path d="M14 11v5" />
    </>
  ),
  edit: (
    <>
      <path d="M12 20h9" />
      <path d="M16.5 3.6a2.1 2.1 0 0 1 3 3L7.2 18.9 3 20l1.1-4.2Z" />
    </>
  ),
  check: <path d="M5 13l4 4L19 7" />,
  chevronDown: <path d="M6 9l6 6 6-6" />,
  chevronLeft: <path d="M15 6l-6 6 6 6" />,
  chevronRight: <path d="M9 6l6 6-6 6" />,
  external: (
    <>
      <path d="M14 4h6v6" />
      <path d="M20 4l-9 9" />
      <path d="M18 14.5V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V7.5A1.5 1.5 0 0 1 5 6h4.5" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2" />
      <path d="M12 19.5v2" />
      <path d="M4.6 4.6L6 6" />
      <path d="M18 18l1.4 1.4" />
      <path d="M2.5 12h2" />
      <path d="M19.5 12h2" />
      <path d="M4.6 19.4L6 18" />
      <path d="M18 6l1.4-1.4" />
    </>
  ),
  moon: <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />,
  monitor: (
    <>
      <rect x="3" y="4.5" width="18" height="12" rx="2.6" />
      <path d="M8.5 20h7" />
      <path d="M12 16.5V20" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 8h6" />
      <path d="M14 8h6" />
      <path d="M4 16h4" />
      <path d="M12 16h8" />
      <circle cx="12" cy="8" r="2" />
      <circle cx="10" cy="16" r="2" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5c1.4-3.6 4.2-5.5 7.5-5.5s6.1 1.9 7.5 5.5" />
    </>
  ),
  bot: (
    <>
      <rect x="4" y="8" width="16" height="12" rx="4.2" />
      <path d="M12 4v4" />
      <path d="M9.4 13.6h.01" />
      <path d="M14.6 13.6h.01" />
      <path d="M9.6 17.4h4.8" />
    </>
  ),
  phone: (
    <>
      <rect x="6.8" y="2.5" width="10.4" height="19" rx="3.2" />
      <path d="M10.8 18.6h2.4" />
    </>
  ),
  clipboard: (
    <>
      <rect x="5" y="5" width="14" height="16" rx="3.2" />
      <path d="M9 5V4.3A1.3 1.3 0 0 1 10.3 3h3.4A1.3 1.3 0 0 1 15 4.3V5" />
      <path d="M9 11h6" />
      <path d="M9 15h4" />
    </>
  ),
  bolt: <path d="M13 2.5 4.8 13.6H11l-.9 8L19.2 10H13Z" />,
  code: (
    <>
      <path d="M8.5 7.5 4 12l4.5 4.5" />
      <path d="M15.5 7.5 20 12l-4.5 4.5" />
      <path d="M13.6 5l-3.2 14" />
    </>
  ),
  translate: (
    <>
      <path d="M4 6h9" />
      <path d="M8.5 6c0 4.2-2 7.4-5 9.2" />
      <path d="M6.2 10.2c1.6 2.8 4.2 4.9 7 5.8" />
      <path d="M13.5 20l3.8-9 3.8 9" />
      <path d="M14.9 17h4.9" />
    </>
  ),
  doc: (
    <>
      <path d="M14 3H7.5A1.5 1.5 0 0 0 6 4.5v15A1.5 1.5 0 0 0 7.5 21h9a1.5 1.5 0 0 0 1.5-1.5V7Z" />
      <path d="M14 3v4h4" />
      <path d="M9 12h6" />
      <path d="M9 16h4" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3c2.6 2.7 4 5.7 4 9s-1.4 6.3-4 9c-2.6-2.7-4-5.7-4-9s1.4-6.3 4-9Z" />
    </>
  ),
  repeat: (
    <>
      <path d="M17 2.5l4 4-4 4" />
      <path d="M3 11.5V10a4 4 0 0 1 4-4h14" />
      <path d="M7 21.5l-4-4 4-4" />
      <path d="M21 12.5V14a4 4 0 0 1-4 4H3" />
    </>
  ),
  logout: (
    <>
      <path d="M15 12H4" />
      <path d="M8.5 7.5 4 12l4.5 4.5" />
      <path d="M10 4h8.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H10" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 7.8h.01" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11" />
      <path d="M7.5 11.5 12 16l4.5-4.5" />
      <path d="M5 20h14" />
    </>
  ),
  gallery: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="3.2" />
      <circle cx="8.6" cy="10" r="1.5" />
      <path d="M4 17l5-4 4 3.2 3-2.2 4 3" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="3.2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l7 2.8v5.7c0 4.6-2.9 7.5-7 9.5-4.1-2-7-4.9-7-9.5V5.8Z" />
      <path d="M9 12l2.2 2.2L15.2 10" />
    </>
  ),
  spark: (
    <>
      <path d="M12 3l1.7 4.6L18.2 9l-4.5 1.4L12 15l-1.7-4.6L5.8 9l4.5-1.4Z" />
      <path d="M18.4 15.4l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z" />
    </>
  ),
  chart: (
    <>
      <path d="M3.5 20h17" />
      <path d="M6 20v-7" />
      <path d="M12 20V6" />
      <path d="M18 20v-5" />
    </>
  ),
};

export function Icon({
  name,
  className = "h-[18px] w-[18px]",
  ...rest
}: { name: IconName } & Omit<SVGProps<SVGSVGElement>, "name">) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      {PATHS[name]}
    </svg>
  );
}

/** شعار سيريان: حرف S متحرك داخل مربع بتدرّج أخضر–ذهبي. مرّر className للحجم و rounded للزوايا. */
export function Logo({
  className = "h-8 w-8",
  rounded = "rounded-[28%]",
}: {
  className?: string;
  rounded?: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center bg-[linear-gradient(140deg,#0c6b5e_0%,#18a18c_46%,#e0b45c_100%)] text-white shadow-[0_10px_24px_-12px_rgba(15,122,107,0.75)] ${rounded} ${className}`}
    >
      <svg
        viewBox="0 0 64 64"
        className="h-[66%] w-[66%]"
        fill="none"
        stroke="currentColor"
        strokeWidth="6.5"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M42 21c-3.5-3-8.5-4-12.5-1.8-4.8 2.6-5.4 7.8-2 10.5 3.5 2.8 9.4 2.7 13 5 4 2.5 3.7 7.4-.3 9.3-4 2-9.6 1.3-13.7-1.7" />
      </svg>
    </span>
  );
}
