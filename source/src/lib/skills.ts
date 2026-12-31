import type { IconName } from "@/components/Icons";

export interface Skill {
  id: string;
  title: string;
  desc: string;
  icon: IconName;
  category: string;
  defaultOn?: boolean;
}

/** مكتبة مهارات سيريان — مدمجة في التطبيق وتعمل دون اتصال. */
export const SKILLS: Skill[] = [
  {
    id: "phone",
    title: "التحكّم بالهاتف",
    desc: "تجهيز أوامر الجهاز وتنفيذها: الكاميرا، المنبّه، الإعدادات، والتطبيقات.",
    icon: "phone",
    category: "الجهاز",
    defaultOn: true,
  },
  {
    id: "code",
    title: "كتابة الأكواد",
    desc: "توليد الأكواد وشرحها ومراجعة أخطائها بلغات متعددة.",
    icon: "code",
    category: "التطوير",
    defaultOn: true,
  },
  {
    id: "plan",
    title: "تخطيط المهام",
    desc: "تفكيك الأهداف إلى مراحل بجدول زمني واقعي.",
    icon: "clipboard",
    category: "الإنتاجية",
    defaultOn: true,
  },
  {
    id: "doc",
    title: "تلخيص المستندات",
    desc: "استخراج الأفكار الأساسية من النصوص الطويلة.",
    icon: "doc",
    category: "المعرفة",
    defaultOn: true,
  },
  {
    id: "writing",
    title: "مساعدة الكتابة",
    desc: "صياغة الرسائل والمقالات وتحسين الأسلوب.",
    icon: "edit",
    category: "المحتوى",
    defaultOn: true,
  },
  {
    id: "translate",
    title: "ترجمة احترافية",
    desc: "نقل المعنى بين العربية والإنجليزية بسلاسة.",
    icon: "translate",
    category: "اللغات",
  },
  {
    id: "data",
    title: "تحليل البيانات",
    desc: "قراءة الجداول والأرقام واستخراج الخلاصات.",
    icon: "chart",
    category: "التحليل",
  },
  {
    id: "research",
    title: "بحث عميق",
    desc: "جمع المعلومات من عدة زوايا ومقارنتها.",
    icon: "globe",
    category: "المعرفة",
  },
  {
    id: "design",
    title: "تصميم واجهات",
    desc: "اقتراح تخطيطات وأنظمة ألوان وتفاصيل بصرية.",
    icon: "spark",
    category: "التصميم",
  },
  {
    id: "automation",
    title: "أتمتة المهام",
    desc: "جدولة الإجراءات المتكررة وتشغيلها تلقائيًا.",
    icon: "repeat",
    category: "الإنتاجية",
  },
];

export const DEFAULT_SKILLS = SKILLS.filter((s) => s.defaultOn).map((s) => s.id);
