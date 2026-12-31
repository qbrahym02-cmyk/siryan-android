import type {
  Artifact,
  DeviceAction,
  DeviceArtifact,
  DeviceInfoArtifact,
  DeviceSnapshot,
  Mode,
  PlanArtifact,
  TraceArtifact,
  TraceStep,
} from "./types";
import type { SkillMeta } from "../data/skills";

export interface EngineHistoryItem {
  role: "user" | "assistant";
  text: string;
}

export interface EngineInput {
  text: string;
  mode: Mode;
  history: EngineHistoryItem[];
  skills: SkillMeta[];
  device: DeviceSnapshot | null;
  attachment?: { name: string; text?: string };
  signal?: AbortSignal;
}

export type EngineEvent = { type: "artifact"; artifact: Artifact } | { type: "delta"; text: string };

/* ───────────────────────── أدوات نصية ───────────────────────── */

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const code = (s: string) => "`" + s + "`";
const fenced = (lang: string, body: string) => "```" + lang + "\n" + body.trim() + "\n```";

function norm(s: string): string {
  return (s || "")
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const has = (n: string, words: string[]): boolean => words.some((w) => n.includes(w));

/** يستخرج موضوعًا قصيرًا من طلب المستخدم ليُستخدم في العناوين والبطاقات. */
export function topicOf(raw: string): string {
  let t = (raw || "").trim().replace(/[،.!؟?\n]+/g, " ");
  t = t.replace(/^(لو سمحت|من فضلك|ساعدني في|ساعدني|أريد|اريد|أحتاج إلى|أحتاج|أحتاج ان|ارغب في|أرغب في|ممكن)\s+/u, "");
  t = t.replace(/^(أنت|انت)\s+/u, "");
  t = t.replace(/^(خطّط لي|خطط لي|خطط|تخطيط|خطة|خطه|اعمل لي|اعمل|اصنع لي|اصنع|سوي لي|سوي|حضّر لي|حضر لي|جهز لي|جهّز|اكتب لي|اكتب|لخص لي|لخص)\s*(ل|لـ|عن|من اجل|من أجل)?\s*/u, "");
  t = t.split(/\s+(?:خلال|خلالَ|في غضون|بسرعة|الان|الآن)\s+/u)[0];
  t = t.replace(/\s+(?:مع فريق|مع ميزانية|من فضلك|لو سمحت).*$/u, "");
  const words = t.split(/\s+/).filter(Boolean).slice(0, 7);
  const out = words.join(" ").replace(/^[\s،.-]+|[\s،.-]+$/g, "");
  return out || "طلبك";
}

type Domain = "product" | "travel" | "study" | "business" | "general";

function detectDomain(n: string): Domain {
  if (has(n, ["تطبيق", "موقع", "منصه", "برنامج", "ابليكيشن", "لعبه", "ميزه", "صفحة هبوط", "متجر الكتروني", "api"]))
    return "product";
  if (has(n, ["رحله", "سفر", "سفريه", "زياره", "عمره", "سياحه", "trip", "flight", "مقصد"])) return "travel";
  if (has(n, ["دراسه", "امتحان", "مذاكره", "تعلم", "دوره", "لغه جديده", "حفظ", "شهاده"])) return "study";
  if (has(n, ["متجر", "شركه", "تجاره", "مبيعات", "تسويق", "علامه تجاريه", "براند", "منتج جديد", "عمل حر", "زياده الايرادات", "اطلاق منتج"]))
    return "business";
  return "general";
}

/* ───────────────────────── بطاقة الخطة ───────────────────────── */

export function planForText(rawText: string, forcedTopic?: string): PlanArtifact {
  const n = norm(rawText);
  const domain = detectDomain(n);
  let topic = (forcedTopic || topicOf(rawText)).trim() || "مشروعك";
  if (domain === "product" && /^اطلاق\s+/u.test(topic)) topic = topic.replace(/^اطلاق\s+/u, "");

  if (domain === "product") {
    return {
      kind: "plan",
      title: `خطة إطلاق: ${topic}`,
      goal: `الوصول إلى نسخة أولى مستقرة من «${topic}» جاهزة للاستخدام الفعلي، بأقل عدد من الميزات وأعلى جودة ممكنة.`,
      total: "3 أسابيع · 12 خطوة",
      phases: [
        {
          title: "1 · النطاق والتجربة",
          duration: "4 أيام",
          items: [
            `اكتب جملة واحدة تصف «${topic}» ولمن هو، وعلّقها أمامك`,
            "حدّد 3 ميزات فقط للنسخة الأولى، وارفض كل ما عداها",
            "ارسم شاشة المحادثة الرئيسية على ورقة قبل كتابة أي كود",
          ],
        },
        {
          title: "2 · بناء النواة",
          duration: "7 أيام",
          items: [
            "ابنِ المسار الأساسي من الطلب إلى الرد، ثم اختبره يدويًا",
            "أضف التخزين المحلي للمحادثات والإعدادات",
            "اجمع الأوضاع الثلاثة (تخطيط · وكيل · هاتف) في زر + واحد",
          ],
        },
        {
          title: "3 · الاختبار والصقل",
          duration: "6 أيام",
          items: [
            "اختبر على هاتف حقيقي بمقاس 720×1280 وعلى شاشة كبيرة",
            "أصلح التمرير والكتابة عند فتح لوحة المفاتيح",
            "اجمع ملاحظات 3 مستخدمين وسجّلها كمهام قابلة للقياس",
          ],
        },
        {
          title: "4 · الإطلاق والتحديث",
          duration: "4 أيام",
          items: [
            "انشر النسخة الأولى مع ملف APK في قناة الإصدارات",
            "فعّل التحديث عن بُعد من ملف الإصدار",
            "جهّز خطة الأسبوع الأول: أي خطأ يصل؟ ومن يصلحه ومتى؟",
          ],
        },
      ],
    };
  }

  if (domain === "travel") {
    return {
      kind: "plan",
      title: `خطة رحلة: ${topic}`,
      goal: `رحلة منظّمة إلى «${topic}» بميزانية معقولة وبرنامج يومي متوازن.`,
      total: "10 أيام · 12 خطوة",
      phases: [
        {
          title: "1 · القرار والميزانية",
          duration: "يومان",
          items: [
            "حدّد التواريخ بمرونة (قبل العطلة أو بعدها بأسبوع) لتوفير التذاكر",
            "قسّم الميزانية: طيران 45٪ · إقامة 30٪ · يوميات 25٪",
            "قارن الأسعار في 3 مصادر قبل أي حجز",
          ],
        },
        {
          title: "2 · الحجوزات",
          duration: "3 أيام",
          items: [
            "احجز الإقامة قريبة من محطة النقل العام لا من المعالم",
            "أضف تأمين السفر واحفظ نسخة رقمية من كل حجز",
            "جهّز بديلًا في حال تأخّر الطيران أو تغيّر الجدول",
          ],
        },
        {
          title: "3 · البرنامج اليومي",
          duration: "3 أيام",
          items: [
            "وزّع الأيام: يومان للطبيعة · يومان للمدينة · يوم للراحة",
            "خصّص لكل يوم معلَمين رئيسيين لا أكثر",
            "اترك وقتًا حرًّا بعد الغداء للمفاجآت",
          ],
        },
        {
          title: "4 · الاستعداد",
          duration: "يومان",
          items: [
            "جهّز حزمة السفر: شواحن، محوّل، أدوية شخصية، نسخ مستندات",
            "حمّل الخرائط والتذاكر على الهاتف لتعمل دون اتصال",
            "أرسل جدولك لشخص قريب واحتفظ برقم الطوارئ",
          ],
        },
      ],
    };
  }

  if (domain === "study") {
    return {
      kind: "plan",
      title: `خطة تعلّم: ${topic}`,
      goal: `إتقان «${topic}» إلى مستوى تستطيع فيه التطبيق العملي دون مساعدة.`,
      total: "4 أسابيع · 12 خطوة",
      phases: [
        {
          title: "1 · الخريطة",
          duration: "3 أيام",
          items: [
            "اكتب ما تريد أن تكون قادرًا عليه في نهاية الشهر",
            "اجمع مصدرًا رئيسيًا واحدًا ورفيقين مساعدين فقط",
            "جهّز مساحة عمل خالية من الإشعارات",
          ],
        },
        {
          title: "2 · التعلّم اليومي",
          duration: "أسبوعان",
          items: [
            "25 دقيقة تعلّم + 20 دقيقة تطبيق، خمسة أيام أسبوعيًا",
            "لخّص كل درس في 3 أسطر بخط يدك",
            "علّم ما تعلّمته لشخص آخر لجيل واحد",
          ],
        },
        {
          title: "3 · التطبيق",
          duration: "10 أيام",
          items: [
            "ابنِ مشروعًا صغيرًا يستخدم كل ما تعلّمته",
            "أعد بناء جزء منه دون النظر إلى المصدر",
            "اطلب مراجعة من شخص أكثر خبرة أو من مجتمع مختص",
          ],
        },
        {
          title: "4 · التثبيت",
          duration: "4 أيام",
          items: [
            "راجع الأخطاء المتكرّرة واحفظها في قائمة",
            "امتحن نفسك باختبار قصير دون مصادر",
            "خطّط للخطوة التالية: ما الذي ستتعمّق فيه بعد ذلك؟",
          ],
        },
      ],
    };
  }

  if (domain === "business") {
    return {
      kind: "plan",
      title: `خطة عمل: ${topic}`,
      goal: `تحويل «${topic}» إلى عمل صغير يعمل بدونك في تفاصيله اليومية.`,
      total: "6 أسابيع · 12 خطوة",
      phases: [
        {
          title: "1 · العميل والمشكلة",
          duration: "أسبوع",
          items: [
            "صف عميلك الأول بدقة: من هو، وما المشكلة التي يدفع لحلّها؟",
            "أجرِ 5 مقابلات قصيرة واسأل عن آخر مرة دفع فيها مقابل حل",
            "اكتب عرض القيمة في جملتين ثم اختبر فهمه على 3 أشخاص",
          ],
        },
        {
          title: "2 · العرض والسعر",
          duration: "10 أيام",
          items: [
            "حدّد أصغر عرض يمكن بيعه فورًا وليس نسخة كاملة",
            "اختر نموذج تسعير واحدًا (اشتراك أو لكل استخدام)",
            "جهّز صفحة واحدة تعرض العرض والنتيجة والسعر",
          ],
        },
        {
          title: "3 · أول 10 عملاء",
          duration: "أسبوعان",
          items: [
            "اختر قناة واحدة للوصول (توصية، شبكة معارف، أو محتوى)",
            "تواصل مع 10 عملاء محتملين يوميًا وسجّل اعتراضاتهم",
            "أصلح العرض بعد كل 5 محادثات ولا تنتظر الإطلاق الكامل",
          ],
        },
        {
          title: "4 · التشغيل والنمو",
          duration: "أسبوع",
          items: [
            "وثّق خطوات تنفيذ الخدمة في قائمة تحقّق",
            "أتمِت أو أسنِد مهمة واحدة لا تحتاج خبرتك",
            "قِس مؤشرين فقط: التكلفة المكتسبة ورضا العميل",
          ],
        },
      ],
    };
  }

  return {
    kind: "plan",
    title: `خطة تنفيذ: ${topic}`,
    goal: `إنجاز «${topic}» خلال أسبوعين بطريقة منظّمة قابلة للقياس.`,
    total: "أسبوعان · 12 خطوة",
    phases: [
      {
        title: "1 · التوضيح",
        duration: "يومان",
        items: [
          "اكتب النتيجة النهائية بجملة واحدة قابلة للقياس",
          "اذكر أهم 3 قيود: الوقت، المال، والأشخاص المتاحين",
          "حدّد أول خطوة صغيرة يمكن تنفيذها اليوم",
        ],
      },
      {
        title: "2 · التجهيز",
        duration: "4 أيام",
        items: [
          "اجمع المصادر والأدوات التي تحتاجها مرة واحدة",
          "قسّم العمل إلى 3 كتل كبيرة ثم إلى مهام يومية",
          "أزل عقبة واحدة معروفة قبل أن تبدأ",
        ],
      },
      {
        title: "3 · التنفيذ",
        duration: "6 أيام",
        items: [
          "نفّذ كتلة واحدة يوميًا دون فتح غيرها",
          "في نهاية كل يوم اكتب: ما أُنجز؟ وما تعطّل؟",
          "اطلب رأيًا خارجيًا في منتصف الطريق",
        ],
      },
      {
        title: "4 · المراجعة",
        duration: "يومان",
        items: [
          "قارن النتيجة بالهدف الأول وحدّد الفجوة",
          "أصلح الخطأ الأكبر ثم أعد الاختبار",
          "سجّل الدروس الثلاث المستخلصة للمرة القادمة",
        ],
      },
    ],
  };
}

function planExplanation(plan: PlanArtifact, inPlanMode: boolean): string {
  const modeNote = inPlanMode
    ? `\n\n> في وضع **التخطيط** أرسم الخطة فقط. للحصول على الكود أو التنفيذ الفعلي، حوّل الوضع إلى **وكيل** واكتب «ابدأ التنفيذ» أو اضغط الزر أسفل البطاقة.`
    : "";
  return (
    `**لماذا هذه الخطة؟** رتّبتها على أربع مراحل حتى تُنجز عمل أسبوع كامل في ${plan.total.split("·")[0].trim()}، وكل مرحلة تنتهي بمخرَج واضح يمكنك تقييمه.\n\n` +
    `- **ابدأ من المرحلة الأولى فقط** ولا تفتح غيرها قبل إغلاقها.\n` +
    `- **قاعدة 3 ميزات:** كل ما لا يخدم الهدف الأساسي يؤجَّل إلى ما بعد الإطلاق.\n` +
    `- **قياس أسبوعي:** في نهاية كل أسبوع اسأل: ما الذي تحرّك فعلًا؟\n\n` +
    `> نصيحة: احتفظ بـ 20٪ من وقتك للطوارئ؛ التأخير في المشاريع الصغيرة يأتي دائمًا من التفاصيل.` +
    modeNote
  );
}

/* ───────────────────────── بطاقة خطوات الوكيل ───────────────────────── */

function traceFor(kind: string): TraceArtifact {
  let steps: TraceStep[];
  if (kind === "code") {
    steps = [
      { label: "فهم الطلب وتحديد المدخلات والمخرجات", detail: "تحليل" },
      { label: "كتابة الحل والتحقّق من منطقه", detail: "توليد الكود" },
      { label: "مراجعة الحالات الحدّية", detail: "قيم فارغة · أخطاء · أداء" },
      { label: "تجهيز الرد وشرح النقاط المهمة", detail: "صياغة" },
    ];
  } else if (kind === "summarize") {
    steps = [
      { label: "قراءة النص وتقسيمه إلى وحدات معنى", detail: "تجزئة" },
      { label: "ترتيب الأفكار بحسب الأهمية", detail: "تحليل" },
      { label: "كتابة الملخص والتحقق من عدم إضافة معلومات", detail: "صياغة" },
    ];
  } else if (kind === "translate") {
    steps = [
      { label: "تحديد اللغة المصدر واللغة الهدف", detail: "تحليل" },
      { label: "ترجمة المعنى مع الحفاظ على النبرة", detail: "ترجمة" },
      { label: "مراجعة الصياغة", detail: "تدقيق" },
    ];
  } else {
    steps = [
      { label: "تحليل الطلب", detail: "فهم النية" },
      { label: "تجميع المعرفة ذات الصلة", detail: "معرفة + مهارات مثبّتة" },
      { label: "صياغة الرد والتحقق منه", detail: "مراجعة" },
    ];
  }
  return { kind: "trace", title: "خطوات التنفيذ", steps };
}

/* ───────────────────────── أدوات التحكّم بالهاتف ───────────────────────── */

const APP_MAP: { re: RegExp; payload: string; label: string }[] = [
  { re: /(يوتيوب|youtube)/, payload: "com.google.android.youtube", label: "يوتيوب" },
  { re: /(واتساب|whatsapp)/, payload: "com.whatsapp", label: "واتساب" },
  { re: /(انستغرام|انستقرام|instagram)/, payload: "com.instagram.android", label: "إنستغرام" },
  { re: /(تلجرام|تيليجرام|telegram)/, payload: "org.telegram.messenger", label: "تيليجرام" },
  { re: /(فيسبوك|facebook)/, payload: "com.facebook.katana", label: "فيسبوك" },
  { re: /(كروم|chrome)/, payload: "com.android.chrome", label: "كروم" },
  { re: /(الخرائط|خرائط|maps)/, payload: "com.google.android.apps.maps", label: "الخرائط" },
  { re: /(جيميل|gmail)/, payload: "com.google.android.gm", label: "جيميل" },
  { re: /(الاعدادات|اعدادات|settings)/, payload: "com.android.settings", label: "الإعدادات" },
  { re: /(الكاميرا|كاميرا|camera)/, payload: "camera", label: "الكاميرا" },
  { re: /(الحاسبه|الاله الحاسبه|calculator)/, payload: "com.android.calculator2", label: "الآلة الحاسبة" },
  { re: /(الموسيقى|الموسيقي|player)/, payload: "music", label: "الموسيقى" },
  { re: /(الساعه|المنبه|clock)/, payload: "clock", label: "الساعة" },
  { re: /(الهاتف|الاتصال|dialer)/, payload: "dialer", label: "الهاتف" },
];

const OPEN_VERB = /(افتح|افتحي|شغل|شغلي|ادخل|ادخلي|ابدا|شغّل|فتح)\s*/;
const INFO_RE = /(بطاريه|البطاريه|الشحن|شاحن|نسبه الشحن|الشبكه|واي فاي|wifi|wi fi|التخزين|المساحه|الرام|ذاكره|مواصفات|معلومات الجهاز|حاله الجهاز|حاله الهاتف|المعالج)/;

/** يحوّل طلبًا نصيًا إلى قائمة إجراءات آمنة قابلة للتنفيذ على الهاتف. */
export function deviceActionsFor(rawText: string): DeviceAction[] {
  const raw = rawText || "";
  const n = norm(raw);
  const out: DeviceAction[] = [];
  const add = (kind: DeviceAction["kind"], label: string, detail: string, payload?: string) => {
    if (out.some((a) => a.kind === kind && a.payload === payload)) return;
    out.push({ id: "a" + (out.length + 1), kind, label, detail, payload, status: "pending" });
  };

  // 1) فتح تطبيق
  if (OPEN_VERB.test(n)) {
    const app = APP_MAP.find((a) => a.re.test(n));
    if (app) {
      add("open_app", `فتح ${app.label}`, `تشغيل تطبيق ${app.label} على الهاتف`, app.payload);
    } else {
      const m = raw.match(/افتح(?:ي)?\s+(?:لي\s+)?([^،,.!؟?\n]{2,28})/u);
      const name = (m?.[1] || "").replace(/^(ال)?(اعدادات|اعداد)\s*/u, "").trim();
      if (name && !/(ال)?(موقع|رابط|الرابط|الموقع|الكاميرا|بطارية|البطارية|صوت|الصوت|فلاش|الفلاش|الكشاف)\b/u.test(name) && name.length <= 24) {
        add("open_app", `فتح ${name}`, `البحث عن تطبيق باسم «${name}» وتشغيله`, name);
      }
    }
  }

  // 2) فتح رابط
  const urlMatch = raw.match(/https?:\/\/[^\s،]+|(?:www\.)[^\s،]+/i);
  if (urlMatch && has(n, ["افتح", "زور", "شاهد", "تصفح", "رابط"])) {
    let url = urlMatch[0].replace(/[).،]+$/u, "");
    if (!/^https?:\/\//i.test(url)) url = "https://" + url;
    add("open_url", "فتح رابط", "فتح الرابط في متصفح الهاتف", url);
  }

  // 3) مشاركة
  if (has(n, ["شارك", "شاركني", "انشر", "ارسل للناس"])) {
    const m = raw.match(/شارك(?:ني)?\s+(?:مع\s+\S+\s+)?([^.!؟?\n]{0,140})/u);
    add("share", "مشاركة نص", "عرض قائمة المشاركة في أندرويد", (m?.[1] || "مرحبًا من سِريان 👋").trim() || "مرحبًا من سِريان 👋");
  }

  // 4) الصوت
  if (/(ارفع|زيد|علي|كبر)\s*(ال)?صوت|volume up|زد الصوت/u.test(n)) add("volume_up", "رفع الصوت", "رفع صوت الوسائط درجة واحدة");
  if (/(اخفض|خفض|انقص|نقص|قلل)\s*(ال)?صوت|volume down|اخفض الصوت/u.test(n)) add("volume_down", "خفض الصوت", "خفض صوت الوسائط درجة واحدة");
  if (/(اكتم|صامت|اسكت|mute)\s*(ال)?صوت|وضع صامت/u.test(n)) add("volume_mute", "كتم الصوت", "كتم صوت الوسائط");

  // 5) الفلاش
  if (has(n, ["فلاش", "الكشاف", "كشاف", "المصباح", "torch", "flashlight"])) {
    if (/(اطف|اطفي|اوقف|اغلق|طف|اطلق|close|off)\b/u.test(n) && !/(شغل|اضاء|ضوء|شغّل)\s/u.test(n)) {
      add("torch_off", "إطفاء الفلاش", "إطفاء مصباح الكاميرا");
    } else {
      add("torch_on", "تشغيل الفلاش", "إضاءة مصباح الكاميرا");
    }
  }

  // 6) الاهتزاز
  if (has(n, ["اهتز", "اهتزاز", "رجف", "vibrate"])) add("vibrate", "اهتزاز قصير", "اهتزاز الهاتف 400 ملّي ثانية", "400");

  // 7) معلومات الجهاز
  if (INFO_RE.test(n)) add("device_info", "قراءة حالة الجهاز", "البطارية والشبكة والتخزين من النظام");

  return out.slice(0, 4);
}

function deviceInfoRows(d: DeviceSnapshot | null): { label: string; value: string }[] {
  const bat = d?.battery != null ? `${d.battery}%${d.charging ? " · يشحن" : " · لا يشحن"}` : "غير متاحة";
  return [
    { label: "الجهاز", value: d?.model || "غير معروف" },
    { label: "النظام", value: `Android ${d?.android || "—"}` },
    { label: "البطارية", value: bat },
    { label: "الشبكة", value: d?.network || "—" },
    { label: "التخزين", value: d?.storage || "—" },
  ];
}

function deviceInfoArtifact(d: DeviceSnapshot | null): DeviceInfoArtifact {
  return { kind: "deviceInfo", title: "حالة الجهاز", rows: deviceInfoRows(d), source: d?.native ? "native" : "simulated" };
}

function deviceArtifact(actions: DeviceAction[]): DeviceArtifact {
  const first = actions[0];
  return {
    kind: "device",
    title: "إجراء على الهاتف",
    summary: actions.length === 1 ? first.label : `${actions.length} إجراءات ستُنفَّذ بالترتيب`,
    actions,
    status: "proposed",
  };
}

function deviceNote(art: DeviceArtifact, native: boolean): string {
  const lines = art.actions.map((a) => `- **${a.label}** — ${a.detail}`).join("\n");
  const foot = native
    ? "سأطلب من النظام تنفيذها الآن ولن يحدث شيء قبل ضغطك على **تنفيذ على الهاتف**."
    : "لن يُنفَّذ شيء قبل موافقتك: راجع القائمة ثم اضغط **تنفيذ على الهاتف**. في معاينة المتصفح تُحاكى النتيجة؛ وداخل تطبيق أندرويد تُنفَّذ على جهازك فعلًا.";
  return `جهّزت لك الإجراءات التالية:\n\n${lines}\n\n${foot}\n\nإن كان أحد التطبيقات غير مثبّت على هاتفك فسأخبرك فورًا بدل أن أفترض نجاح العملية.`;
}

function deviceInfoNote(d: DeviceSnapshot | null): string {
  if (d?.native) {
    return (
      "هذه قراءة حيّة من جهازك:\n\n" +
      `- **الجهاز:** ${d.model}\n- **النظام:** Android ${d.android}\n- **البطارية:** ${d.battery != null ? `${d.battery}%${d.charging ? " ويشحن حاليًا" : ""}` : "غير متاحة"}\n- **الشبكة:** ${d.network}\n- **التخزين:** ${d.storage}\n\n` +
      "هل تريد أن أفتح لك الإعدادات، أو أرفع الصوت، أو أضيء الفلاش؟ اطلبها وسأجهّز الإجراء ثم أنتظر موافقتك."
    );
  }
  return (
    "هذه قراءة **توضيحية** لأنك تستعرض نسخة المعاينة في المتصفح؛ لا يستطيع المتصفح الوصول إلى جهازك:\n\n" +
    "- **الجهاز:** معاينة المتصفح (قيمة تجريبية)\n- **النظام:** Android 14 (تجريبي)\n- **البطارية:** 84% ويشحن (قيمة تجريبية)\n- **الشبكة:** Wi‑Fi\n\n" +
    "داخل تطبيق أندرويد أقرأ هذه القيم الحقيقية من النظام. جرّب هناك: «افتح الإعدادات» أو «شغّل الفلاش» — وكل إجراء ينتظر موافقتك أولًا."
  );
}

/* ───────────────────────── الإجابات ───────────────────────── */

function codeAnswer(n: string): string {
  const pySample = fenced(
    "python",
    `import pandas as pd

def clean_csv(path: str, out_path: str) -> pd.DataFrame:
    """ينظّف ملف CSV ويعيد إطار البيانات النظيف."""
    df = pd.read_csv(path)

    # 1) أسماء أعمدة موحّدة: حروف صغيرة وبلا مسافات
    df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]

    # 2) حذف الصفوف المكرّرة والفارغة تمامًا
    df = df.drop_duplicates().dropna(how="all")

    # 3) تحويل الأعمدة الرقمية المخزّنة كنصوص
    for col in df.select_dtypes(include="object"):
        parsed = pd.to_numeric(df[col], errors="coerce")
        if parsed.notna().mean() > 0.8:
            df[col] = parsed

    # 4) توحيد النصوص وتعبئة الفراغات
    for col in df.select_dtypes(include="object"):
        df[col] = df[col].astype(str).str.strip().replace({"nan": pd.NA}).fillna("غير معروف")

    df.to_csv(out_path, index=False, encoding="utf-8-sig")
    return df

if __name__ == "__main__":
    clean = clean_csv("data.csv", "data_clean.csv")
    print(clean.shape)`,
  );

  const sqlSample = fenced(
    "sql",
    `-- 1) فهرس مركّب يخدم الشرط والترتيب معًا
CREATE INDEX idx_orders_customer_created
  ON orders (customer_id, created_at DESC);

-- 2) ترقيم keyset بدل OFFSET البعيد
SELECT id, total, created_at
FROM orders
WHERE customer_id = $1
  AND created_at < $2      -- آخر created_at وصلت إليه
ORDER BY created_at DESC
LIMIT 50;`,
  );

  const reactSample = fenced(
    "tsx",
    `import { useEffect, useState } from "react";

/** يرجع القيمة بعد توقّف الكتابة عنها بمدة delay. */
export function useDebounced<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}

// الاستخدام:
// const query = useDebounced(input, 350);
// useEffect(() => { if (query) search(query); }, [query]);`,
  );

  const fetchSample = fenced(
    "ts",
    `export async function getJSON<T>(url: string, timeoutMs = 8000): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}`,
  );

  const htmlSample = fenced(
    "html",
    `<article class="card">
  <span class="badge">جديد</span>
  <h3>مساعدك في جيبك</h3>
  <p>خطّط، نفّذ، وتحكّم بهاتفك من محادثة واحدة.</p>
  <button type="button">جرّب الآن</button>
</article>

<style>
  .card { max-width: 22rem; padding: 1.25rem; border-radius: 1.25rem;
          background: #101219; color: #f5f2ec; font-family: system-ui, sans-serif;
          display: grid; gap: .6rem; }
  .badge { justify-self: start; padding: .15rem .6rem; border-radius: 99px;
           background: #ff7a45; color: #1c0c04; font-size: .7rem; font-weight: 700; }
  h3 { margin: 0; font-size: 1.15rem; }
  p { margin: 0; line-height: 1.8; color: #a3a1ab; }
  button { margin-top: .4rem; padding: .65rem 1rem; border: 0; border-radius: 99px;
           background: #ff7a45; color: #1c0c04; font-weight: 700; cursor: pointer; }
</style>`,
  );

  if (has(n, ["sql", "استعلام", "قاعده بيانات", "قواعد البيانات", "فهرس", "index", "query", "جدول"])) {
    return (
      "بطء الاستعلام على جدول بهذا الحجم يكاد يكون دائمًا واحدًا من ثلاثة: فهرس ناقص، قراءة أكثر مما تحتاج، أو ترقيم بعيد. لنبدأ بالحل الأكبر أثرًا:\n\n" +
      sqlSample +
      "\n\n**ما الذي يغيّر الأداء فعلًا؟**\n" +
      "- **الفهرس المركّب:** ترتيب الأعمدة مهم؛ ضع عمود الشرط أولًا وعمود الترتيب ثانيًا حتى يخدم الفهرس `WHERE` و`ORDER BY` معًا.\n" +
      "- **`SELECT` صريح بدل `*`:** يقلّل قراءة الصفحات ويمنع إبطال فهرس التغطية.\n" +
      "- **`keyset` بدل `OFFSET`:** الصفحة رقم 2000 لا تحتاج قراءة 100 ألف صف قبل عرض 50.\n\n" +
      "### خطوات التحقق\n1. شغّل `EXPLAIN (ANALYZE, BUFFERS)` قبل التغيير وبعده.\n2. قِس الزمن على نفس البيانات ونفس الشرط.\n3. قارن عدد الصفوف المقروءة لا زمن التنفيذ وحده.\n\n" +
      "إن كان 90٪ من استعلاماتك على صفوف حديثة فقط، فهرس جزئي (`WHERE created_at > now() - interval '30 days'`) سيكون أصغر وأسرع. أرسل لي `EXPLAIN` الحالي وسأحدّد لك الفهر المناسب."
    );
  }

  if (has(n, ["python", "بايثون", "csv", "pandas", "تنظيف", "بيانات", "تحليل", "ملف"])) {
    return (
      "إليك دالة بايثون كاملة لتنظيف ملف CSV قبل تحليله — تعمل على أي ملف وتعيد النتيجة جاهزة:\n\n" +
      pySample +
      "\n\n**ما تفعله الدالة:**\n" +
      "- **توحيد الأسماء:** حتى لا تختلف `Price` عن `price ` وتحتاج لإصلاحها في كل استعلام.\n" +
      "- **تحويل ذكي للأرقام:** يحوّل العمود الرقمي المخزّن كنص إذا كان أكثر من 80٪ منه أرقامًا.\n" +
      "- **حذف آمن:** يزيل التكرار والصفوف الفارغة تمامًا، ويترك الأعمدة الأخرى لقرارك.\n\n" +
      "### للاستخدام\nسطر واحد: `clean = clean_csv(\"data.csv\", \"data_clean.csv\")`. إن أردت تحليلًا إحصائيًا سريعًا بعدها: `clean.describe()` ثم أرسل لي النتيجة وسأفسّرها لك."
    );
  }

  if (has(n, ["html", "css", "صفحه", "صفحة", "لاندنج", "landing", "تصميم موقع", "كارت", "بطاقه"])) {
    return (
      "هذه بطاقة صفحة هبوط متجاوبة بلا أي مكتبات — الصقها في أي ملف HTML:\n\n" +
      htmlSample +
      "\n\n**ملاحظات سريعة:**\n" +
      "- استخدمت `display: grid` مع `gap` بدل الهوامش، فتتوزّع العناصر تلقائيًا.\n" +
      "- زر واحد بارز (طلبه المستخدم الأساسي) بدل ثلاثة أزرار متنافسة.\n" +
      "- الألوان هنا متغيّرة عمدًا؛ استبدلها بمتغيّرات هويتك `--accent`.\n\n" +
      "هل أحوّلها إلى مكوّن React أو أضيف لها وضعًا فاتحًا؟"
    );
  }

  if (has(n, ["api", "fetch", "طلب", "requests", "http", "json", "واجهه برمجيه", "رابط"])) {
    return (
      "هذه دالة جلب JSON مع مهلة زمنية ومعالجة أخطاء واضحة — تكفي لتبدأ بها أي تكامل:\n\n" +
      fetchSample +
      "\n\n**لماذا بهذه الطريقة؟**\n" +
      "- **`AbortController`** يمنع بقاء الطلب معلّقًا إلى الأبد عندما تضعف الشبكة.\n" +
      "- **فحص `res.ok`** لأن `fetch` لا يفشل مع رموز 4xx/5xx.\n" +
      "- **`finally`** يضمن إلغاء المؤقّت في كل الحالات.\n\n" +
      "لاحظ أن المفتاح الحسّاس لا يوضع في تطبيق الهاتف؛ اجعل الطلب يمرّ عبر خدمة وسيطة تتحكّم فيها."
    );
  }

  if (has(n, ["react", "رياكت", "tsx", "jsx", "مكون", "مكوّن", "hook", "هوك", "واجهه", "typescript", "javascript", "جافا"])) {
    return (
      "إليك هوك `useDebounced` جاهزًا للاستخدام — مفيد للبحث والإدخال بدون إغراق الخدمة بالطلبات:\n\n" +
      reactSample +
      "\n\n**الفكرة:** كل تغيير يعيد ضبط المؤقّت، فلا تُرسل القيمة إلا بعد أن يسكت المستخدم للمدة المحدّدة.\n\n" +
      "- **للنقرات** استخدم نفس الفكرة مع `useCallback`.\n" +
      "- **تذكّر تنظيف المؤقّت** في `return`؛ بدونه ستحصل على تحديثات لحالة مكوّن أُزيل.\n\n" +
      "هل تريد نسخة منه للبحث مع إلغاء الطلب السابق عبر `AbortController`؟"
    );
  }

  return (
    "إليك دالة صغيرة عالية الفائدة في الواجهات: **debounce** للتقليل من استدعاء دالة أثناء الكتابة السريعة.\n\n" +
    fetchSample +
    "\n\n**متى تستخدمها؟**\n" +
    "- البحث الفوري أثناء الكتابة.\n" +
    "- حفظ المسودّات تلقائيًا.\n" +
    "- أي حدث يتكرّر بسرعة (تمرير، تحجيم نافذة) وتريد معالجته بهدوء.\n\n" +
    "صف لي اللغة أو الإطار الذي تعمل به (Python، JavaScript، Dart، Kotlin…) وسأكتب الحل المناسب له مباشرة."
  );
}

function summarizeAnswer(raw: string, attachmentText?: string): string {
  const source = (attachmentText || (raw.trim().length > 180 ? raw : "")).replace(/\s+/g, " ").trim();
  if (!source) {
    return (
      "أرسل لي النص الذي تريد تلخيصه، أو أرفقه كملف نصي (TXT · MD · CSV) من زر **+** ثم **إرفاق ملف** وسأختصره لك في نقاط.\n\n" +
      "**كيف ألخّص؟**\n- أستخرج الأفكار الرئيسية بالترتيب الذي وردت فيه.\n- أتجاهل التكرار والحشو.\n- أفصل النتيجة عن رأيي إن أردت تقييمًا."
    );
  }
  const sentences = source
    .split(/(?<=[.!؟?])\s+|\n+/u)
    .map((s) => s.trim())
    .filter((s) => s.length >= 30);
  const picks: string[] = [];
  const seen = new Set<string>();
  for (const s of sentences) {
    const key = s.slice(0, 40);
    if (seen.has(key)) continue;
    seen.add(key);
    picks.push(s.length > 170 ? s.slice(0, 167).trimEnd() + "…" : s);
    if (picks.length === 5) break;
  }
  if (picks.length === 0) {
    const chunk = source.length > 170 ? source.slice(0, 167).trimEnd() + "…" : source;
    picks.push(chunk);
  }
  const bullets = picks.map((p, i) => `${i + 1}. ${p}`).join("\n");
  return (
    `لخّصتُ لك النص في ${picks.length} ${picks.length === 1 ? "نقطة" : "نقاط"} رئيسية:\n\n` +
    bullets +
    "\n\n**ملاحظة:** هذا ملخص استخلاصي للنص المعروض دون إضافة أي معلومة من خارجه.\n\n> إن أردت تركيزًا على جانب معيّن (الأرقام، النتائج، التوصيات) قل لي وسأعيد التلخيص من تلك الزاوية."
  );
}

function translateAnswer(raw: string): string {
  const phrases: [string, string][] = [
    ["صباح الخير", "Good morning"],
    ["مساء الخير", "Good evening"],
    ["كيف حالك", "How are you?"],
    ["شكرا جزيلا", "Thank you very much"],
    ["شكرا", "Thank you"],
    ["عفوا", "You're welcome"],
    ["أين محطة القطار", "Where is the train station?"],
    ["كم السعر", "How much is it?"],
    ["أحتاج مساعدة", "I need help"],
    ["إلى اللقاء", "Goodbye"],
    ["هل تتحدث الإنجليزية", "Do you speak English?"],
    ["لا أفهم", "I don't understand"],
  ];
  const cleaned = norm(raw)
    .replace(/(ترجم|ترجمه|ترجمي|translate)\s*/u, "")
    .replace(/(من العربيه|من العربية|الى الانجليزيه|إلى الإنجليزية|الي الانجليزيه|بالانجليزيه|بالإنجليزية|بالفرنسيه|بالفرنسية|من فضلك|لو سمحت)/gu, "")
    .trim();

  const forward = phrases.find(([ar]) => cleaned.includes(norm(ar)));
  if (forward) {
    return `**الترجمة إلى الإنجليزية:**\n\n> ${forward[1]}\n\n- العبارة الأصلية: «${forward[0]}».\n- المحافظة على النبرة كما هي؛ وهذه صياغة مهذّبة تصلح للمحادثة اليومية.\n\nهل تريد ترجمة عبارات أخرى أو صياغة أطول بهذه العبارة؟`;
  }
  const reverse = phrases.find(([, en]) => cleaned.includes(norm(en)));
  if (reverse) {
    return `**الترجمة إلى العربية:**\n\n> ${reverse[0]}\n\nهل تريد استخدامها في رسالة رسمية أم في محادثة عادية؟`;
  }
  return (
    "الترجمة الحرة تحتاج محركًا لغويًا متصلًا بالشبكة؛ أما في هذه النسخة المحلية فأعمل دون اتصال، ولذلك أستطيع فقط ترجمة عبارات قصيرة شائعة (مثل «صباح الخير» أو «كم السعر؟»).\n\n" +
    "**ما يجب أن تعرفه:**\n- أرسل العبارة القصيرة وحدها بصيغة «ترجم: …» وسأترجمها إن كانت من العبارات المدعومة.\n- للنصوص الطويلة والترجمة المتخصّصة، شغّل المحرك السحابي من إعدادات النسخة المثبّتة.\n\nجرّب: «ترجم: صباح الخير»."
  );
}

function explainAnswer(n: string): string {
  if (has(n, ["react", "رياكت", "المكونات", "مكون"])) {
    return (
      "**React** مكتبة جافاسكربت لبناء واجهات المستخدم من مكوّنات صغيرة قابلة لإعادة الاستخدام.\n\n" +
      "**الفكرة الأساسية:** الواجهة دالة من حالتك. تبدأ بوصف الشكل المطلوب، وعندما تتغيّر الحالة تُعيد React حساب ما يجب أن يظهر في الشاشة.\n\n" +
      "- **المكوّن:** دالة تُرجع عناصر الواجهة، وتُقسّم الشاشة إلى قطع مستقلة.\n- **الخاصيات (props):** مدخلات المكوّن، تُقرأ ولا تُعدَّل داخله.\n- **الحالة (state):** بيانات تتغيّر مع الوقت، وتغييرها يُعيد الرسم.\n- **التأثيرات (useEffect):** للتعامل مع ما هو خارج React: الشبكة، المؤقّتات، والتخزين.\n\n" +
      "**متى تختاره؟** عندما تكون الواجهة تفاعلية بطبيعتها (قوائم، حقول، محادثات) وتحتاج نظام مكوّنات واضحًا. لا تحتاجه لموقع ثابت من صفحتين.\n\n> الخطأ الأشهر عند المبتدئين: وضع كل شيء في حالة واحدة كبيرة. ابدأ صغيرًا وارفع الحالة فقط عندما تحتاجها.\n\nأريد مثالًا واقعيًا يستخدم `useState` و`useEffect` معًا؟"
    );
  }
  if (has(n, ["api", "واجهه برمجيه", "واجهة برمجية", "rest", "endpoint"])) {
    return (
      "**واجهة البرمجة (API)** عقد بين برنامجين: برنامج يطلب، وآخر يستجيب وفق قواعد متّفق عليها.\n\n" +
      "**كيف تعمل؟** يرسل العميل طلبًا (مثل `GET /users`) إلى عنوان محدّد، فيعيد الخادم حالة (200 أو 404) وبيانات غالبًا بصيغة JSON.\n\n" +
      "- **نقطة النهاية (endpoint):** عنوان يمثّل موردًا أو عملية.\n- **الطريقة:** `GET` للقراءة، `POST` للإنشاء، `PUT/PATCH` للتعديل، `DELETE` للحذف.\n- **الحالة:** رموز تبدأ بـ 2 للنجاح، 4 لخطأ الطلب، 5 لخطأ الخادم.\n- **المفتاح:** لا يوضع في تطبيق الهاتف؛ يُستخدم عبر وسيط آمن.\n\n**متى تحتاجها؟** كلما كان لديك أكثر من واجهة (موقع، تطبيق، لوحة تحكّم) يجب أن تتشارك البيانات نفسها.\n\nهل تريد أن أشرح تصميم REST جيدًا أو الفرق بين REST وGraphQL؟"
    );
  }
  if (has(n, ["ذكاء اصطناعي", "الذكاء الاصطناعي", "نموذج لغوي", "llm", "gpt", "شات جي بي تي", "المساعد"])) {
    return (
      "**النموذج اللغوي الكبير (LLM)** نظام يُدرَّب على كميات ضخمة من النصوص ليتعلّم أن يتوقّع الكلمة التالية، فيكتسب قدرة على الحوار والتلخيص والكتابة.\n\n" +
      "**كيف يعمل؟** تُقسَّم النصوص إلى وحدات صغيرة (tokens)، ويتعلّم النموذج احتمال تسلسلها. عند الطلب يقرأ سياقك ثم يولّد استجابة chunk بعد chunk.\n\n" +
      "- **السياق:** ما تقوله الآن + ما سبق أن قلته + التعليمات.\n- **المعرفة المحدودة:** النموذج لا يعرف ما لم يتعلّمه ولا ما حدث بعد تدريبه.\n- **الهلوسة:** قد يبني إجابة مقنعة على معلومة غير صحيحة، لذا تحقّق من المهم.\n\n**لماذا يهمّك؟** لأن جودة النتيجة تعتمد على وضوح طلبك وسياقك أكثر من أي شيء آخر.\n\nهل تريد أن أشرح الفرق بين النموذج المحلي والسحابي وأثر ذلك على الخصوصية؟"
    );
  }
  if (has(n, ["sql", "قاعده بيانات", "الاستعلامات", "الفهرسه", "فهرس"])) {
    return (
      "**SQL** لغة التخاطب مع قواعد البيانات العلائقية: الجداول صفوف وأعمدة، والاستعلام يصف البيانات التي تريدها لا طريقة جلبها.\n\n" +
      "- **الفهرس** شجرة بحث تُسرّع القراءة مقابل كتابة أبطأ قليلًا ومساحة إضافية.\n- **الربط (JOIN)** يجمع صفوفًا من جدولين بمفتاح مشترك.\n- **التجميع (GROUP BY)** يحوّل صفوفًا كثيرة إلى ملخصات.\n\n**ترتيب التنفيذ مهم:** تكتب `SELECT … FROM … WHERE …`، لكن المحرك يبدأ غالبًا بقراءة الجداول والفلترة ثم الترتيب والتجميع.\n\nلتحسين استعلام بطيء: شغّل `EXPLAIN ANALYZE` أولًا، ولا تُضف فهارس على العمى. أرسل لي استعلامك وسأحلّله."
    );
  }
  return (
    `سؤال جيد. سأشرح **${topicOf(n)}** على ثلاث طبقات حتى تتكوّن لك صورة كاملة:\n\n` +
    "**1. ما هو؟** هو طريقة منظّمة لتحقيق هدف محدّد، لكي تتخذ قرارات أقل وأسرع بدل أن تعتمد على المحاولة والخطأ.\n\n" +
    "**2. كيف يعمل؟** له مدخلات (وقت، بيانات، أدوات) وخطوات مرتبة، ومخرَج يمكن قياسه. كلما كانت الخطوة أصغر كان التصحيح أسرع.\n\n" +
    "**3. متى يفشل؟** عادةً حين نبدأ من الحل قبل وضوح الهدف، أو حين نجمع خطوتين كبيرتين في واحدة فلا نعرف أين حدث الخطأ.\n\n" +
    "**الخطوة العملية الآن:** اكتب لي في سطرين: أين أنت اليوم؟ وما النتيجة التي تريدها بالضبط؟ وسأعطيك شرحًا مخصّصًا لحالتك بدل الإطار العام."
  );
}

function ideasAnswer(raw: string): string {
  const topic = topicOf(raw);
  return (
    `إليك 6 أفكار عملية حول **${topic}** مرتّبة من الأسهل إلى الأكثر طموحًا:\n\n` +
    "1. **جرّبها في 5 دقائق:** خصّص أولى دقائق اليوم لأصغر إصدار قابل للتجربة، بدل انتظار الخطوة المثالية.\n" +
    "2. **حوّلها إلى قرار واحد:** صِغ المشكلة كسؤال «هل نضيف X أم نؤجّله؟» حتى لا تتحوّل إلى نقاش مفتوح.\n" +
    "3. **اجعلها مرئية:** لوحة فيها عمودان فقط (اليوم · لاحقًا) أفضل من قائمة مهام طويلة لا يقرأها أحد.\n" +
    "4. **اختصرها بضابط:** أي طلب جديد لا يخدم هدف الأسبوع يُرفض تلقائيًا، بلا مناقشة.\n" +
    "5. **أضف لمسة إبداعية:** حوّل النتيجة إلى بطاقة قابلة للمشاركة؛ المشاركون يرون أنفسهم في المنتج.\n" +
    "6. **أتمتها بعد أول استخدام:** وثّق الخطوات واجعل شخصًا آخر ينفّذها، فما لا يستطيع غيرك تشغيله ليس مشروعًا بعد.\n\n" +
    "**كيف أختار؟** اختر فكرة واحدة فقط، واكتب بجانبها: ما الذي سيتغيّر إن نجحت؟ إن لم تجد جوابًا واضحًا فاستبدلها.\n\n" +
    "هل تريد أن أحوّل إحداها إلى خطة تنفيذ مصغّرة؟"
  );
}

function emailAnswer(raw: string): string {
  const topic = topicOf(raw);
  return (
    `إليك مسودة رسالة جاهزة حول **${topic}** — عدّلها كما تشاء:\n\n` +
    "**الموضوع:** طلب بخصوص " + topic + "\n\n" +
    "تحية طيّبة،\n\n" +
    "أكتب إليكم بخصوص " + topic + ". بعد مراجعة التفاصيل المتاحة، أرغب في الحصول على توضيحٍ حول ماهية الخطوات المطلوبة من جهتي والمدّة المتوقّعة للتنفيذ.\n\n" +
    "قد أرفقت لكم ما يتوفر لديّ من معلومات، ويَسعدني تقديم أي تفاصيل إضافية تحتاجونها. أفضّل أن يكون الرد مكتوبًا حتى يسهل الرجوع إليه.\n\n" +
    "شكرًا لتفهّمكم، وبانتظار ردّكم.\n\n" +
    "وتفضلوا بقبول فائق الاحترام،\n[اسمك]\n[صفة] · [رقم الهاتف أو البريد]\n\n" +
    "**نصائح سريعة:**\n- اجعل الطلب واحدًا في كل رسالة.\n- اذكر مهلة زمنية واضحة («نهاية هذا الأسبوع») بدل «في أقرب وقت».\n- راجع السطر الذي يحمل الاسم قبل الإرسال.\n\nهل أضيف فقرة عن الميزانية أو أختصر الرسالة إلى نصف حجمها؟"
  );
}

function executeAnswer(raw: string): string {
  const title = raw.replace(/^[^:：]*[:：]\s*/u, "").trim();
  return (
    `لنبدأ التنفيذ${title ? `: **${title}**` : ""}. هذه أول خطوة عملية بدل الكلام النظري:\n\n` +
    "**مخرَج الجولة الأولى — وثيقة نطاق من صفحة واحدة:**\n" +
    "- **لمن؟** صف عميلًا واحدًا محتملًا: عمره، مشكلته، وما يستخدمه اليوم.\n" +
    "- **المشكلة:** جملة واحدة على النمط: «يعاني X من Y عندما Z».\n" +
    "- **الميزات الثلاث الأولى:** المحادثة · الأوضاع الثلاثة · التحديث عن بُعد، وكل ما عداها خارج النطاق صراحةً.\n" +
    "- **معيار النجاح:** ما الذي يجب أن يحدث حتى تعتبر الجولة ناجحة؟\n\n" +
    "أجبني في 3 أسطر عن «لمن؟» و«المشكلة؟» و«معيار النجاح؟»، وسأحوّلها إلى مهام قابلة للتتبّع مع ترتيب تنفيذها."
  );
}

function generalAnswer(raw: string): string {
  const topic = topicOf(raw);
  return (
    `فهمت أنك تسأل عن **${topic}**. هذه طريقة تفكير عملية تساعدك على التقدّم من أول خطوة:\n\n` +
    "**1. وضّح الهدف** — اكتب النتيجة المطلوبة بجملة واحدة، ثم اسأل: كيف أعرف أنني وصلت؟ إن لم تستطع الإجابة فأنت تحتاج توضيحًا قبل التنفيذ.\n" +
    "**2. قلّل النطاق** — اختر أصغر جزء يعطيك نتيجة ملموسة اليوم. المشاريع تتعطّل لأنها تبدأ كبيرة.\n" +
    "**3. اختبر سريعًا** — قِس النتيجة بمعيار واحد فقط (سرعة، دقّة، أو رضا). القياس يحوّل الرأي إلى حقيقة.\n" +
    "**4. كرّر** — حسّن الخطوة التي أعطت أكبر فرق، واترك الباقي.\n\n" +
    "**خطأ شائع:** إضافة أدوات وميزات قبل التأكد من أن أبسط مسار يعمل من أوله إلى آخره.\n\n" +
    "أخبرني بمزيد من السياق (المجال، الأداة، أو المشكلة بالضبط) وسأعطيك إجابة أدقّ وأمثلة عملية."
  );
}

function skillsNote(installed: SkillMeta[], kind: string): string {
  if (!installed.length) return "";
  const wanted =
    kind === "code"
      ? ["web-development", "mobile-apps", "programming-languages", "backend-apis", "databases"]
      : kind === "plan"
        ? ["productivity", "software-architecture", "business-strategy"]
        : [];
  const relevant = installed.filter((s) => wanted.includes(s.c)).slice(0, 2);
  const chosen = relevant.length ? relevant : installed.slice(0, 2);
  return `\n\n> استعنتُ بمهارات مثبّتة: ${chosen.map((s) => code(s.id)).join("، ")}.`;
}

/* ───────────────────────── المحرّك ───────────────────────── */

type Intent = "greeting" | "thanks" | "deviceInfo" | "device" | "execute" | "plan" | "code" | "summarize" | "translate" | "explain" | "ideas" | "email" | "general";

function detectIntent(raw: string, n: string, mode: Mode, attachment?: { text?: string }): Intent {
  const words = n.split(" ").filter(Boolean);
  const greetingRe = /^(مرحبا|اهلا|اهلين|السلام عليكم|سلام|صباح الخير|صباح النور|مساء الخير|مساء النور|هاي|هلو|hello|hi|hey|bonjour|salut|coucou|salam)\b/u;
  if (greetingRe.test(n) && words.length <= 6) return "greeting";
  if (/^(شكرا|شكرا لك|شكرا جزيلا|مشكور|جزاك الله|thanks|thank you|merci)\b/u.test(n) && words.length <= 6) return "thanks";

  if (INFO_RE.test(n) && !OPEN_VERB.test(n) && !/(ارفع|اخفض|اكتم|اهتز|شارك|فلاش|كشاف)/.test(n)) return "deviceInfo";
  if (deviceActionsFor(raw).length > 0) return "device";

  if (/^(ابدأ|ابدا|نبدا|لنبدا|نفذ|نفّذ|ابدء|start)\s*(ال)?(تنفيذ|خطه|الخطه|خطة|الخطة|العمل)/u.test(n)) return "execute";
  if (mode === "plan") return "plan";
  if (/(ترجم|ترجمه|translate)/u.test(n)) return "translate";
  if (attachment?.text || /(لخص|تلخيص|ملخص|اختصر|summar)/u.test(n)) return "summarize";
  if (
    /(اكتب|اصنع|صنع|سوي|اعمل|انشئ|ابني|ابن|اصلح|حل|حلل|كود|كودينج|داله|سكربت|برنامج|مكون|مكوّن|class|function|sql|python|javascript|typescript|react|html|css|api|fetch|regex|bug|خطا|بيثون|بايثون|جافا|كوتلن|dart|flutter)/u.test(
      n,
    ) ||
    has(n, ["csv", "pandas", "json"])
  )
    return "code";
  if (/(افكار|اقترح|اقتراحات|اسم|تسميه|شعار|اسم مميز|ideas)/u.test(n)) return "ideas";
  if (/(ايميل|بريد الكتروني|رساله|خطاب|email|mail)/u.test(n)) return "email";
  if (/(خطه|خطط|تخطيط|برنامج زمني|جدول زمني|روتين|plan|roadmap)/u.test(n)) return "plan";
  if (/(اشرح|اشرحي|ما هو|ما هي|ماذا يعني|لماذا|كيف يعمل|وضح|explain)/u.test(n)) return "explain";
  return "general";
}

async function* say(text: string, signal?: AbortSignal): AsyncGenerator<EngineEvent> {
  const words = text.split(" ");
  for (let i = 0; i < words.length; i += 3) {
    if (signal?.aborted) return;
    const chunk = words.slice(i, i + 3).join(" ");
    const piece = i + 3 < words.length ? chunk + " " : chunk;
    if (piece.length > 120) {
      // مقاطع طويلة (أكواد بلا مسافات) تُبَثّ على دفعات حتى يظهر التدفّق بسلاسة
      for (let j = 0; j < piece.length; j += 56) {
        if (signal?.aborted) return;
        yield { type: "delta", text: piece.slice(j, j + 56) };
        await sleep(14);
      }
    } else {
      yield { type: "delta", text: piece };
      await sleep(17 + Math.min(24, chunk.length));
    }
  }
}

const SMALL = {
  greeting: (name?: string) =>
    `أهلًا ${name ? `يا ${name}` : "بك"} 👋 أنا **سِريان**، مساعدك في هذه المساحة.\n\n` +
    "أستطيع أن أخطّط معك، أكتب الكود، ألخّص المستندات، وأتحكّم بهاتفك بعد موافقتك.\n\n" +
    "جرّب أن تقول: «خطّط لإطلاق ميزة جديدة» أو «اكتب لي دالة Python» — أو اضغط زر **+** لاختيار الوضع المناسب.",
  thanks: () => "على الرحب والسعة 🌿 إن احتجت شيئًا آخر فأنا هنا. هل نكمل من حيث توقّفنا أم نبدأ موضوعًا جديدًا؟",
};

export async function* runEngine(input: EngineInput): AsyncGenerator<EngineEvent> {
  const { text, mode, device, attachment, signal, skills } = input;
  const raw = (text || "").trim();
  const n = norm(raw || attachment?.name || "");

  await sleep(240);
  if (signal?.aborted) return;

  const intent = detectIntent(raw, n, mode, attachment);
  const installed = skills || [];

  if (intent === "greeting") {
    yield* say(SMALL.greeting(), signal);
    return;
  }
  if (intent === "thanks") {
    yield* say(SMALL.thanks(), signal);
    return;
  }

  if (intent === "deviceInfo") {
    yield { type: "artifact", artifact: deviceInfoArtifact(device) };
    yield* say(deviceInfoNote(device), signal);
    return;
  }

  if (intent === "device") {
    const actions = deviceActionsFor(raw);
    const art = deviceArtifact(actions);
    if (!actions.some((a) => a.kind === "device_info")) {
      art.simulated = !device?.native;
    }
    yield { type: "artifact", artifact: art };
    yield* say(deviceNote(art, !!device?.native), signal);
    return;
  }

  if (intent === "plan") {
    const plan = planForText(raw);
    yield { type: "artifact", artifact: plan };
    const note = skillsNote(installed, "plan");
    yield* say(planExplanation(plan, mode === "plan") + note, signal);
    return;
  }

  // الأوضاع غير الخطة: الوكيل يعرض خطوات التنفيذ أوّلًا، والهاتف يجيب إجابة مباشرة.
  if (mode === "agent") {
    yield { type: "artifact", artifact: traceFor(intent) };
  }

  let body: string;
  let noteKind = intent;

  switch (intent) {
    case "code":
      body = codeAnswer(n);
      break;
    case "summarize":
      body = summarizeAnswer(raw, attachment?.text);
      noteKind = "general";
      break;
    case "translate":
      body = translateAnswer(raw);
      noteKind = "general";
      break;
    case "explain":
      body = explainAnswer(n);
      noteKind = "general";
      break;
    case "ideas":
      body = ideasAnswer(raw);
      break;
    case "email":
      body = emailAnswer(raw);
      break;
    case "execute":
      body = executeAnswer(raw);
      noteKind = "general";
      break;
    default:
      body = generalAnswer(raw);
      noteKind = "general";
  }

  body += skillsNote(installed, noteKind);
  yield* say(body, signal);
}
