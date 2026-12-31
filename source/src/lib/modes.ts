import type { IconName } from "@/components/Icons";
import type { Mode } from "./types";

export interface ModeInfo {
  id: Mode;
  label: string;
  desc: string;
  icon: IconName;
  placeholder: string;
}

/** الأوضاع الثلاثة التي يختارها المستخدم من زر + بجانب صندوق المحادثة. */
export const MODES: ModeInfo[] = [
  {
    id: "agent",
    label: "وكيل",
    icon: "bot",
    desc: "يكتب الأكواد والنصوص، يحلّل ويشرح خطوة بخطوة.",
    placeholder: "اكتب رسالة إلى سيريان…",
  },
  {
    id: "plan",
    label: "تخطيط",
    icon: "clipboard",
    desc: "يفكّك هدفك إلى مراحل بجدول زمني واقعي.",
    placeholder: "ما الهدف الذي تريد تخطيطه؟",
  },
  {
    id: "phone",
    label: "هاتف",
    icon: "phone",
    desc: "يجهّز أوامر جهازك: الكاميرا، المنبّه، الإعدادات.",
    placeholder: "قل لسيريان ماذا يفعل على هاتفك…",
  },
];

export const modeMeta = (mode: Mode): ModeInfo => MODES.find((m) => m.id === mode) ?? MODES[0];
