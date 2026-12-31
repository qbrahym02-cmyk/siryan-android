import { SKILLS } from "./skills";
import type { Artifact, Mode, Role } from "./types";

export interface EngineMessage {
  role: Role;
  content: string;
}

export interface EngineInput {
  messages: EngineMessage[];
  mode: Mode;
  skills: string[];
  serverUrl?: string;
  userName?: string;
}

export interface EngineExtras {
  artifact?: Artifact;
  suggestions?: string[];
}

interface Composed extends EngineExtras {
  text: string;
}

type Topic = "greet" | "thanks" | "code" | "plan" | "write" | "translate" | "general";
type CodeVariant = "react" | "python" | "kotlin" | "js";

/* ------------------------------------------------------------------ */
/*  أدوات مساعدة                                                       */
/* ------------------------------------------------------------------ */

const GREET_WORDS = "مرحبا|أهلا|اهلا|السلام عليكم|صباح الخير|مساء الخير|هاي|هلا|hi|hello|كيف حالك|كيف الحال";
const GREET_RE = new RegExp(`(${GREET_WORDS})[\\s،,.!؟?]*`, "g");
const THANKS_RE = /(شكرا|مشكور|يعطيك العافية|thanks|thank you)/;

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه");

const hasAny = (t: string, words: string[]) => words.some((w) => t.includes(norm(w)));
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const fence = (lang: string, code: string) => ["```" + lang, code.replace(/\n+$/, ""), "```"].join("\n");
const abortError = () => {
  const err = new Error("aborted");
  err.name = "AbortError";
  return err;
};
const firstNameOf = (name?: string) => (name ?? "").trim().split(/\s+/)[0] ?? "";
const restate = (text: string, max = 110) => {
  const t = text.replace(/\s+/g, " ").trim().replace(/[.؟?!]+$/u, "");
  return t.length > max ? t.slice(0, max - 1).trimEnd() + "…" : t;
};

const GENERIC_AGENT_SUGGESTIONS = ["اكتب كودًا بلغة Python", "خطّط ليوم عمل بسيط", "صِغ لي بريدًا قصيرًا"];

const PRODUCT_STEPS = [
  { title: "تحديد السوق والمستخدم", detail: "اختر مدينة انطلاق واحدة، وحدّد ثلاث فئات مطاعم، واكتب شخصية المستخدم الأساسية." },
  { title: "رسم رحلة الطلب", detail: "ارسم مسار العميل من اختيار المطعم حتى التوصيل، وسجّل نقاط الاحتكاك الثلاث الأكبر." },
  { title: "بناء النسخة الأولى", detail: "تطبيق طلبات + لوحة مطعم + لوحة مندوب، بحد أدنى من الميزات يكفي لإتمام طلب حقيقي." },
  { title: "تشغيل تجربة محدودة", detail: "عشرة مطاعم وعشرون مندوبًا ومئة طلب حقيقي، لقياس زمن التسليم ومعدل الإلغاء." },
  { title: "القياس والتوسّع", detail: "راجع المؤشرات، أصلح أكبر نقطة تسريب، ثم أضف حيًا أو مدينة جديدة." },
];

const GENERAL_STEPS = [
  { title: "توضيح الهدف", detail: "اكتب النتيجة المطلوبة بجملة واحدة قابلة للقياس." },
  { title: "جمع المدخلات", detail: "حدّد المعلومات والأدوات والوقت والأشخاص الذين تحتاجهم." },
  { title: "التقسيم إلى مهام", detail: "قسّم العمل إلى مهام صغيرة لا تتجاوز كل منها 90 دقيقة." },
  { title: "تنفيذ النسخة الأولى", detail: "ابدأ بأصغر جزء قابل للتجربة، ثم وسّعه تدريجيًا." },
  { title: "المراجعة والتحسين", detail: "قِس النتيجة، أصلح أكبر عائق، ثم أغلق الخطة." },
];

function etaRanges(total: number, weights: number[]): string[] {
  const out: string[] = [];
  let cursor = 1;
  weights.forEach((weight, i) => {
    const start = Math.min(cursor, total);
    const len = Math.max(1, Math.round(total * weight));
    const end = i === weights.length - 1 ? total : Math.max(start, Math.min(total, start + len - 1));
    out.push(start === end ? `اليوم ${start}` : `اليوم ${start} إلى ${end}`);
    cursor = end + 1;
  });
  return out;
}

/* ------------------------------------------------------------------ */
/*  اكتشاف نوع الطلب                                                    */
/* ------------------------------------------------------------------ */

function detectTopic(text: string): Topic {
  const t = norm(text);
  const stripped = t.replace(GREET_RE, "").replace(/[\s،,.!؟?]+/g, " ").trim();
  if (!stripped) return THANKS_RE.test(t) ? "thanks" : "greet";
  if (hasAny(t, ["ترجم", "ترجمه", "translate"])) return "translate";
  if (
    hasAny(t, [
      "كود",
      "برمج",
      "برمجه",
      "react",
      "python",
      "بايثون",
      "kotlin",
      "كوتلن",
      "جافا",
      "javascript",
      "typescript",
      "داله",
      "function",
      "component",
      "html",
      "css",
      "tailwind",
      "api",
      "سكربت",
    ])
  ) {
    return "code";
  }
  if (hasAny(t, ["خطه", "خطط", "تخطيط", "رودماب", "roadmap", "اهداف", "هدف", "مشروع", "اطلاق", "تنظيم", "جدول زمني"])) return "plan";
  if (hasAny(t, ["بريد", "ايميل", "رساله", "مقال", "منشور", "تغريده", "صياغه", "اعد صياغه", "خطاب", "محتوي", "دعوه", "اكتب", "جدول اعمال"])) {
    return "write";
  }
  return "general";
}

/* ------------------------------------------------------------------ */
/*  الردود                                                             */
/* ------------------------------------------------------------------ */

function greeting(input: Pick<EngineInput, "userName">): Composed {
  const name = firstNameOf(input.userName);
  const text = [
    `أهلًا${name ? " " + name : ""}. أنا سيريان، جاهز لمساعدتك.`,
    "- **تخطيط** — أحوّل أهدافك إلى مراحل بجدول زمني واضح.\n- **وكيل** — أكتب الأكواد والنصوص وأشرح الحلول خطوة بخطوة.\n- **هاتف** — أجهّز أوامر جهازك: الكاميرا، المنبّه، الإعدادات.",
    "اختر الوضع من زر **+** بجانب صندوق المحادثة، ثم اكتب طلبك.",
  ].join("\n\n");
  return { text, suggestions: GENERIC_AGENT_SUGGESTIONS };
}

function thanksCompose(): Composed {
  return {
    text: "على الرحب والسعة. إن احتجت أي شيء آخر فأنا هنا.",
    suggestions: GENERIC_AGENT_SUGGESTIONS,
  };
}

const CODE_VARIANTS: Record<CodeVariant, { intro: string; lang: string; code: string; notes: string[] }> = {
  react: {
    intro: "سأبني لك شاشة تسجيل دخول كاملة: بطاقة واحدة، حقول واضحة، وتحقق قبل الإرسال.",
    lang: "jsx",
    code: `import { useState } from "react";

export default function LoginCard({ onSubmit }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!form.email.includes("@")) return setError("أدخل بريدًا إلكترونيًا صحيحًا");
    if (form.password.length < 6) return setError("كلمة المرور أقل من 6 أحرف");
    setError("");
    onSubmit?.(form);
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto w-full max-w-sm space-y-4 rounded-3xl border border-slate-200 bg-white p-8 shadow-xl">
      <h1 className="text-2xl font-semibold text-slate-900">مرحبًا بعودتك</h1>
      <input name="email" value={form.email} onChange={handleChange}
        placeholder="البريد الإلكتروني"
        className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-teal-600" />
      <input name="password" type="password" value={form.password} onChange={handleChange}
        placeholder="كلمة المرور"
        className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-teal-600" />
      {error && <p className="text-sm text-rose-600">{error}</p>}
      <button className="w-full rounded-xl bg-teal-700 py-3 font-medium text-white transition hover:bg-teal-800">
        تسجيل الدخول
      </button>
    </form>
  );
}`,
    notes: [
      "تحقّق فوري من البريد وكلمة المرور قبل إرسال النموذج.",
      "حالة واحدة `form` تُحدَّث بمعالج واحد لكل الحقول.",
      "`onSubmit` يسلّم البيانات جاهزة لأي واجهة خلفية.",
    ],
  },
  python: {
    intro: "سأكتب لك دالة بايثون قصيرة ونظيفة تؤدي الغرض، مع معالجة للمدخلات غير الصالحة.",
    lang: "python",
    code: `def summarize(values, limit=3):
    """يعيد أعلى القيم مع مجموعها، ويتجاهل المدخلات غير الصالحة."""
    clean = []
    for value in values:
        try:
            clean.append(float(value))
        except (TypeError, ValueError):
            continue
    clean.sort(reverse=True)
    return clean[:limit], sum(clean)


print(summarize(["12", 7, None, "3.5", "x"]))`,
    notes: [
      "تتجاهل المدخلات غير الصالحة بدل أن تتوقف.",
      "تعمل على أي قائمة أو مكرّر.",
      "دالة قصيرة يسهل اختبارها وإعادة استخدامها.",
    ],
  },
  kotlin: {
    intro: "سأكتب لك مكوّنًا بسيطًا بواجهة Jetpack Compose يعرض بطاقة ترحيب قابلة لإعادة الاستخدام.",
    lang: "kotlin",
    code: `@Composable
fun WelcomeCard(name: String, onContinue: () -> Unit) {
    Card(
        modifier = Modifier.fillMaxWidth().padding(16.dp),
        shape = RoundedCornerShape(24.dp)
    ) {
        Column(Modifier.padding(20.dp)) {
            Text("أهلًا $name", style = MaterialTheme.typography.titleLarge)
            Spacer(Modifier.height(8.dp))
            Button(onClick = onContinue) { Text("متابعة") }
        }
    }
}`,
    notes: [
      "مكوّن مستقل يستقبل البيانات عبر المعاملات.",
      "يعمل داخل أي شاشة Compose دون تعديل.",
      "يمكن ربط `onContinue` بمنطق التنقّل مباشرة.",
    ],
  },
  js: {
    intro: "سأكتب لك دالة JavaScript مختصرة تفصل المنطق عن العرض وتسهل اختبارها.",
    lang: "javascript",
    code: `export function groupBy(items, getKey) {
  return items.reduce((groups, item) => {
    const key = getKey(item);
    (groups[key] ||= []).push(item);
    return groups;
  }, {});
}

// مثال
const orders = [{ city: "دمشق" }, { city: "حمص" }, { city: "دمشق" }];
console.log(groupBy(orders, (order) => order.city));`,
    notes: [
      "تجميع أنيق دون مكتبات خارجية.",
      "تعمل مع أي نوع من العناصر عبر دالة المفتاح.",
      "سهلة الاختبار: مدخلات واضحة ومخرج واحد.",
    ],
  },
};

function codeCompose(text: string, input: Pick<EngineInput, "skills" | "userName">): Composed {
  const t = norm(text);
  const variant: CodeVariant = hasAny(t, ["python", "بايثون"])
    ? "python"
    : hasAny(t, ["kotlin", "كوتلن", "اندرويد", "jetpack"])
      ? "kotlin"
      : hasAny(t, ["react", "رياكت", "واجهه", "tailwind", "component", "css", "html"])
        ? "react"
        : "js";
  const v = CODE_VARIANTS[variant];
  const steps: { label: string; tool: string; status: "done" }[] = [
    { label: "فهم الطلب وتحديد المدخلات", tool: "siryan.reason", status: "done" },
    { label: "كتابة الحل", tool: "code.write", status: "done" },
    { label: "مراجعة الأخطاء والحالات الحدّية", tool: "code.review", status: "done" },
  ];
  if (input.skills.includes("design")) {
    steps.push({ label: "تحسين التفاصيل البصرية", tool: "design.ui", status: "done" });
  }
  steps.push({ label: "شرح الحل واقتراح الخطوة التالية", tool: "siryan.explain", status: "done" });

  const used = SKILLS.filter((s) => input.skills.includes(s.id) && (s.id === "code" || s.id === "design")).map((s) => s.title);
  const output = [
    v.intro,
    "### الكود",
    fence(v.lang, v.code),
    ["**ما يميّز هذا الحل**", ...v.notes.map((n) => "- " + n)].join("\n"),
    "**الخطوة التالية** انسخ الكود واستبدل الأسماء بما يناسب مشروعك، أو قل لي «أضف…» وسأعدّله.",
  ].join("\n\n");

  return {
    text: output,
    artifact: {
      kind: "agent",
      title: "خطوات التنفيذ",
      meta: `${steps.length} خطوات${used.length ? " · " + used.join("، ") : ""}`,
      steps,
    },
    suggestions: ["أضف التحقق من البريد في الكود", "أضف مؤشر تحميل في الواجهة", "حوّل الكود إلى TypeScript"],
  };
}

function writeCompose(text: string, input: Pick<EngineInput, "skills" | "userName">): Composed {
  const t = norm(text);
  const sender = firstNameOf(input.userName) || "—";
  const isEmail = hasAny(t, ["بريد", "ايميل", "رساله", "دعوه", "خطاب"]);
  const steps: { label: string; tool: string; status: "done" }[] = [
    { label: "تحليل الطلب والجمهور", tool: "siryan.reason", status: "done" },
    { label: "صياغة المسودة", tool: "writing.draft", status: "done" },
    { label: "مراجعة الأسلوب والاختصار", tool: "writing.style", status: "done" },
  ];
  const used = SKILLS.filter((s) => input.skills.includes(s.id) && s.id === "writing").map((s) => s.title);

  if (isEmail) {
    const body = [
      "### مسودة البريد",
      "**الموضوع:** دعوة لاجتماع قصير حول أولويات الأسبوع",
      "مرحبًا فريق العمل،\n\nأودّ دعوتكم إلى اجتماع قصير لا يتجاوز 30 دقيقة، يوم **الاثنين الساعة 10:00 صباحًا**، لمراجعة أولويات الأسبوع وتوزيع المهام.",
      "**جدول الاجتماع**\n- مستجدات الأسبوع الماضي (5 دقائق)\n- أولويات الأسبوع الحالي (10 دقائق)\n- توزيع المهام والمخاطر (10 دقائق)\n- أسئلة مفتوحة (5 دقائق)",
      `من فضلكم أكّدوا الحضور بالرد على هذه الرسالة قبل نهاية يوم الخميس.\n\nمع التحية،\n${sender}`,
    ].join("\n\n");
    return {
      text: body,
      artifact: {
        kind: "agent",
        title: "خطوات التنفيذ",
        meta: `${steps.length} خطوات${used.length ? " · " + used.join("، ") : ""}`,
        steps,
      },
      suggestions: ["أعد صياغة البريد بأسلوب أكثر رسمية", "أضف جدول أعمال آخر إلى البريد", "اختصر البريد إلى 80 كلمة"],
    };
  }

  const body = [
    "### هيكل جاهز للصياغة",
    `${restate(text)} — هذا هيكل مقترح يمكن البناء عليه فورًا:`,
    "**الخطّاف** افتتاحية من سطرين تربط القارئ بحاجة واضحة.\n**الجوهر** ثلاث نقاط قصيرة، لكل نقطة فكرة واحدة ومثال ملموس.\n**الخاتمة** تلخيص في جملة، ثم دعوة واحدة إلى إجراء محدد.",
    "أخبرني بالجمهور والنبرة المطلوبة لأكتب لك المسودة الكاملة، أو قل «أعد صياغة النص» لتغيير الأسلوب.",
  ].join("\n\n");
  return {
    text: body,
    artifact: { kind: "agent", title: "خطوات التنفيذ", meta: `${steps.length} خطوات`, steps },
    suggestions: ["أعد صياغة النص بأسلوب أكثر رسمية", "أضف جدول أعمال إلى البريد", "اكتب لي بريدًا قصيرًا"],
  };
}

function goalOf(raw: string): string {
  let g = raw.replace(/[.؟?!\n]+$/gu, "").replace(/["«»]/g, "").replace(/\s+/g, " ").trim();
  g = g.replace(/^(?:من فضلك|لو سمحت|ساعدني في|أريد أن|أريد|اريد|خطّط|خطط|تخطيط|ضع خطة|ضع خطه|اعمل خطة|اعمل خطه|اصنع|جهّز)\s*/u, "");
  g = g.replace(/^(?:ل|إلى|الى)(?=[ء-ي])/u, "");
  g = g.trim();
  return g.length > 58 ? g.slice(0, 56).trimEnd() + "…" : g || "هدفك";
}

function planCompose(rawText: string, _input: Pick<EngineInput, "skills" | "userName">): Composed {
  const text = rawText.trim();
  const t = norm(text);
  const goal = goalOf(text);
  const daysMatch = text.match(/(\d+)\s*(?:يوم|يوما|يوماً|أيام|يومًا)/);
  const total = daysMatch ? Math.min(120, Math.max(3, parseInt(daysMatch[1], 10))) : 14;
  const product = hasAny(t, ["تطبيق", "موقع", "متجر", "منصه", "منتج", "سوق", "startup", "شركه ناشئه", "اطلاق", "توصيل"]);
  const steps = product ? PRODUCT_STEPS : GENERAL_STEPS;
  const etas = etaRanges(total, [0.1, 0.2, 0.3, 0.25, 0.15]);
  const artifact: Artifact = {
    kind: "plan",
    title: goal ? `خطة: ${goal}` : "الخطة المقترحة",
    meta: `${total} يومًا · ${steps.length} مراحل`,
    steps: steps.map((step, i) => ({ ...step, eta: etas[i] })),
  };
  const intro = product
    ? `هدف طموح مثل «${goal}» يحتاج إلى تقسيم واضح قبل أول سطر من التنفيذ. هذه خطة ${total} يومًا موزّعة على ${steps.length} مراحل:`
    : `سأحوّل «${goal}» إلى خطة عملية خلال ${total} يومًا، مرحلة بعد مرحلة:`;
  const textOut = [
    intro,
    ["**معايير النجاح**", "- نتيجة ملموسة في نهاية كل مرحلة، لا مهام مفتوحة بلا مخرجات.", "- مراجعة قصيرة كل أسبوع: ما الذي تحرّك؟ وما الذي تعطّل؟", "- قرار واحد واضح في نهاية المدة: توسّع، عدّل، أو توقّف."].join("\n"),
  ].join("\n\n");
  return {
    text: textOut,
    artifact,
    suggestions: ["وزّع المراحل على فريق من 3 أشخاص", "أضف ميزانية تقديرية للخطة", "اختصر الخطة إلى 7 أيام"],
  };
}

function phoneCompose(text: string, input: Pick<EngineInput, "skills">): Composed {
  const t = norm(text);
  const skillNote = input.skills.includes("phone") ? "" : "مهارة «التحكّم بالهاتف» غير مفعّلة حاليًا؛ فعّلها من مكتبة المهارات لتجهيز الأوامر تلقائيًا.";
  const note = "تُنفَّذ الأوامر فعليًا على أندرويد عبر جسر سيريان؛ وهذه معاينة للواجهة والمخرجات." + (skillNote ? " " + skillNote : "");
  const withNote = (s: string) => s + (skillNote ? "\n\n" + skillNote : "");

  if (hasAny(t, ["كاميرا", "صوره", "سيلفي", "تصوير", "التقط", "مؤقت", "اماميه", "خلفيه"])) {
    const capture = hasAny(t, ["التقط", "صوره جديده", "الان"]);
    const actions = capture
      ? [
          { label: "عدّ تنازلي 3 ثوانٍ", detail: "مع نبضة صوتية خفيفة" },
          { label: "التقاط الصورة", detail: "12MP · HDR تلقائي" },
          { label: "حفظ في المعرض", detail: "مجلد الكاميرا" },
        ]
      : [
          { label: "فتح تطبيق الكاميرا", detail: "الكاميرا الرئيسية" },
          { label: "ضبط الوضع على «صورة»", detail: "12MP · HDR تلقائي" },
          { label: "العدّ التنازلي 3 ثوانٍ", detail: "لتثبيت الهاتف" },
        ];
    return {
      text: withNote(
        capture
          ? "حاضر. التقطت الصورة وحفظتها في المعرض."
          : "حاضر. جهّزت الكاميرا على جهازك: الوضع «صورة» والعدّ التنازلي 3 ثوانٍ. اضغط زر الالتقاط متى شئت، أو قل «التقط الصورة» وسأفعلها عنك.",
      ),
      artifact: { kind: "phone", title: "التحكّم بالجهاز", meta: `محاكاة · ${actions.length} إجراءات`, note, actions },
      suggestions: ["بدّل إلى الكاميرا الأمامية", "التقط الصورة الآن", "اضبط المؤقّت على 10 ثوانٍ"],
    };
  }

  if (hasAny(t, ["واتساب", "رساله", "تلجرام", "sms", "راسل"])) {
    const actions = [
      { label: "فتح واتساب", detail: "من الشاشة الرئيسية" },
      { label: "فتح المحادثة الأخيرة", detail: "دون إرسال أي شيء" },
      { label: "تجهيز نص الرسالة", detail: "جاهزة للمراجعة قبل الإرسال" },
    ];
    return {
      text: withNote("جهّزت المسودة في واتساب دون إرسالها. راجع النص ثم اضغط إرسال، أو اطلب مني تعديله."),
      artifact: { kind: "phone", title: "التحكّم بالجهاز", meta: `محاكاة · ${actions.length} إجراءات`, note, actions },
      suggestions: ["افتح الكاميرا", "اضبط منبّهًا على 6:30", "افتح الإعدادات"],
    };
  }

  if (hasAny(t, ["منبه", "نبهني", "المنبه", "ساعه"])) {
    const tm = text.match(/(\d{1,2})\s*[:.]?\s*(\d{2})?/);
    const hh = String(Math.min(12, Math.max(1, tm ? parseInt(tm[1], 10) : 7))).padStart(2, "0");
    const mm = tm && tm[2] ? tm[2] : "00";
    const actions = [
      { label: "فتح تطبيق الساعة", detail: "تبويب المنبّهات" },
      { label: `إنشاء منبّه ${hh}:${mm}`, detail: "متكرر: من الأحد إلى الخميس" },
      { label: "تفعيل المنبّه", detail: "رنين تدريجي · اهتزاز" },
    ];
    return {
      text: withNote(`أضفت منبّهًا على الساعة ${hh}:${mm}. سيبدأ الرنين تدريجيًا، ويمكنك إلغاؤه بالقول «أزل المنبّه».`),
      artifact: { kind: "phone", title: "التحكّم بالجهاز", meta: `محاكاة · ${actions.length} إجراءات`, note, actions },
      suggestions: ["أزل المنبّه", "افتح الإعدادات", "افتح الكاميرا"],
    };
  }

  if (hasAny(t, ["اعدادات", "واي فاي", "wifi", "بلوتوث", "طيران", "صوت", "سطوع", "بطاريه", "شبكه"])) {
    const target = hasAny(t, ["واي فاي", "wifi", "شبكه"])
      ? { label: "الانتقال إلى إعدادات الشبكة", detail: "شبكات Wi-Fi المتاحة" }
      : hasAny(t, ["بلوتوث"])
        ? { label: "الانتقال إلى إعدادات البلوتوث", detail: "الأجهزة المقترنة" }
        : hasAny(t, ["طيران"])
          ? { label: "الانتقال إلى وضع الطيران", detail: "لوحة الاتصالات" }
          : hasAny(t, ["صوت", "سطوع"])
            ? { label: "الانتقال إلى الصوت والعرض", detail: "مستوى الصوت والسطوع" }
            : { label: "الانتقال إلى الإعدادات", detail: "الإعدادات السريعة" };
    const actions = [
      { label: "فتح تطبيق الإعدادات", detail: "ينتقل مباشرة إلى القسم المطلوب" },
      target,
      { label: "تجهيز التغيير", detail: "بانتظار تأكيدك قبل التطبيق" },
    ];
    return {
      text: withNote("فتحت الإعدادات ووقفت عند القسم المطلوب. أخبرني بالقيمة التي تريدها وسأطبّقها بعد تأكيدك."),
      artifact: { kind: "phone", title: "التحكّم بالجهاز", meta: `محاكاة · ${actions.length} إجراءات`, note, actions },
      suggestions: ["فعّل وضع الطيران", "اضبط المنبّه على 6:30", "افتح الكاميرا"],
    };
  }

  return {
    text: "لم أتعرّف على إجراء محدد في طلبك. جرّب صيغة أوضح، مثل:\n- «افتح الكاميرا والتقط صورة»\n- «اضبط منبّهًا على 6:30»\n- «افتح واتساب وجهّز رسالة»\n- «افتح الإعدادات»",
    suggestions: ["افتح الكاميرا", "اضبط منبّهًا على 6:30", "افتح الإعدادات"],
  };
}

function translateCompose(): Composed {
  return {
    text: [
      "### الترجمة",
      "الترجمة الفورية تحتاج إلى محرك سيريان المتصل؛ نسخة المعاينة هذه لا تحتوي نموذج ترجمة حقيقيًا، لذلك لن أخمّن معنى نصّك.",
      "**بدائل متاحة الآن**\n- أعد صياغة النص أو اختصره في وضع «وكيل».\n- جهّز مسودة رسالة بلغة أخرى ثم راجعها بنفسك.",
      "**للتفعيل** اربط عنوان خدمة سيريان من: الإعدادات ← المحرك.",
    ].join("\n\n"),
    suggestions: GENERIC_AGENT_SUGGESTIONS,
  };
}

function generalCompose(text: string): Composed {
  return {
    text: [
      "### حول طلبك",
      `يبدو أن «${restate(text)}» يحتاج إلى فهم أعمق مما يقدّمه محرك المعاينة المحلي، لذا لن أخترع إجابة غير موثوقة.`,
      "**ما أستطيع فعله الآن مباشرة**\n- **وكيل** — كتابة الأكواد وشرحها، وصياغة النصوص المهنية.\n- **تخطيط** — تفكيك أي هدف إلى مراحل بجدول زمني واقعي.\n- **هاتف** — تجهيز أوامر الجهاز: الكاميرا، المنبّه، الإعدادات.",
      "**لتفعيل الإجابات الكاملة** اربط عنوان خدمة سيريان من: الإعدادات ← المحرك. لا تُخزَّن أي مفاتيح API على جهازك.",
    ].join("\n\n"),
    suggestions: GENERIC_AGENT_SUGGESTIONS,
  };
}

/** اربط آخر رسالة من المستخدم بالنمط المناسب. */
export function composeReply(rawText: string, input: Pick<EngineInput, "mode" | "skills" | "userName">): Composed {
  const text = (rawText ?? "").trim();
  if (!text) return generalCompose("");
  const topic = detectTopic(text);
  if (topic === "greet") return greeting(input);
  if (topic === "thanks") return thanksCompose();
  if (input.mode === "phone") return phoneCompose(text, input);
  if (input.mode === "plan" || topic === "plan") return planCompose(text, input);
  if (topic === "code") return codeCompose(text, input);
  if (topic === "write") return writeCompose(text, input);
  if (topic === "translate") return translateCompose();
  return generalCompose(text);
}

function lastUserText(messages: EngineMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === "user") return messages[i].content;
  }
  return "";
}

/** بطاقة المخرجات + الاقتراحات التي تُعرض بعد انتهاء الرد. */
export function buildExtras(input: EngineInput): EngineExtras {
  const composed = composeReply(lastUserText(input.messages), input);
  return { artifact: composed.artifact, suggestions: composed.suggestions };
}

async function* streamText(text: string, signal?: AbortSignal): AsyncGenerator<string, void, unknown> {
  const tokens = text.match(/\S+\s*|\n/g) ?? [];
  let buf = "";
  for (let i = 0; i < tokens.length; i++) {
    if (signal?.aborted) throw abortError();
    buf += tokens[i];
    const flush = buf.includes("\n") || buf.length >= 14 || i === tokens.length - 1;
    if (flush) {
      yield buf;
      const delay = buf.includes("\n") ? 28 : 12;
      buf = "";
      await sleep(delay);
    }
  }
  if (buf) yield buf;
}

/**
 * المحرك الرئيسي للردود:
 * - إن وُجد serverUrl يُرسل الطلب إلى خدمة SIRYAN الخارجية (بدون أي مفاتيح على العميل).
 * - وإلا يعمل بمحرك المعاينة المحلي المدمج.
 */
export async function* streamEngine(input: EngineInput, signal?: AbortSignal): AsyncGenerator<string, void, unknown> {
  if (signal?.aborted) throw abortError();
  const serverUrl = input.serverUrl?.trim();
  if (serverUrl) {
    const res = await fetch(serverUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: input.messages, mode: input.mode, skills: input.skills }),
      signal,
    });
    if (!res.ok) throw new Error(`تعذّر الاتصال بخدمة سيريان (رمز ${res.status}).`);
    const raw = await res.text();
    let reply = raw;
    try {
      const data = JSON.parse(raw) as { reply?: unknown; content?: unknown; message?: unknown };
      reply = String(data.reply ?? data.content ?? data.message ?? raw);
    } catch {
      /* الرد نصّي وليس JSON */
    }
    yield* streamText(reply.trim() || "…", signal);
    return;
  }
  const { text } = composeReply(lastUserText(input.messages), input);
  yield* streamText(text, signal);
}
