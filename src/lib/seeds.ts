import type { Conversation, DeviceArtifact } from "./types";
import { deviceActionsFor, planForText } from "./engine";

const MIN = 60_000;
const HOUR = 3_600_000;
const DAY = 86_400_000;

const code = (s: string) => "`" + s + "`";
const fenced = (lang: string, body: string) => "```" + lang + "\n" + body.trim() + "\n```";

/** محادثات توضيحية تُنشأ عند أول دخول حتى لا يبدأ الشريط الجانبي فارغًا. */
export function seedConversations(): Conversation[] {
  const now = Date.now();
  const rawPlan = "أريد خطة لإطلاق تطبيق سريان خلال ثلاثة أسابيع، مع فريق من شخصين فقط.";
  const rawSql = "استعلام SQL عندي بطيء جدًا على جدول فيه 4 ملايين صف، كيف أحسّنه؟";
  const rawPhone = "افتح إعدادات البطارية وأخبرني بنسبة الشحن.";
  const rawSummary =
    "لخّص لي هذا التقرير: ارتفعت المبيعات في الربع الأول بنسبة 18% مقارنة بالربع السابق، لكن هامش الربح انخفض من 32% إلى 27% بسبب زيادة تكاليف الشحن. أعلى نمو جاء من المنطقة الغربية بمبيعات 420 ألف دولار، بينما تراجعت المنطقة الشرقية بنسبة 6%. توصي الإدارة بإعادة التفاوض مع شركات الشحن وتقليل الخصومات الموسمية.";

  const sqlCode = fenced(
    "sql",
    `-- 1) فهرس مركّب يخدم الشرط والترتيب معًا
CREATE INDEX idx_orders_customer_created
  ON orders (customer_id, created_at DESC);

-- 2) ترقيم keyset بدل OFFSET البعيد
SELECT id, total, created_at
FROM orders
WHERE customer_id = $1
  AND created_at < $2
ORDER BY created_at DESC
LIMIT 50;`,
  );

  const phoneActions = deviceActionsFor(rawPhone).map((a, i) => ({
    ...a,
    status: "done" as const,
    result:
      a.kind === "device_info"
        ? "محاكاة · البطارية 84% وتشحن · Wi‑Fi"
        : i === 0
          ? "محاكاة · فُتحت شاشة الإعدادات (نتيجة توضيحية)"
          : "محاكاة · نُفِّذ الإجراء",
  }));

  const phoneArtifact: DeviceArtifact = {
    kind: "device",
    title: "إجراء على الهاتف",
    summary: phoneActions.length === 1 ? phoneActions[0].label : `${phoneActions.length} إجراءات ستُنفَّذ بالترتيب`,
    actions: phoneActions,
    status: "executed",
    simulated: true,
  };

  const plan = planForText(rawPlan, "تطبيق سريان");

  return [
    {
      id: "seed-plan",
      title: "خطة إطلاق تطبيق سريان",
      mode: "plan",
      pinned: true,
      createdAt: now - 3 * HOUR,
      updatedAt: now - 2 * HOUR,
      messages: [
        {
          id: "seed-plan-u1",
          role: "user",
          mode: "plan",
          text: rawPlan,
          createdAt: now - 3 * HOUR,
          status: "done",
        },
        {
          id: "seed-plan-a1",
          role: "assistant",
          mode: "plan",
          createdAt: now - 3 * HOUR + 40_000,
          status: "done",
          artifacts: [plan],
          text:
            "**لماذا هذه الخطة؟** رتّبتها على أربع مراحل حتى يُنجَز الإطلاق خلال 3 أسابيع دون أن تضغط على نفسك في الأسبوع الأخير.\n\n" +
            "- **ابدأ من المرحلة الأولى فقط** ولا تفتح غيرها قبل إغلاقها.\n" +
            "- **قاعدة 3 ميزات:** المحادثة، الأوضاع الثلاثة، والتحديث عن بُعد؛ وما عداها يؤجَّل.\n" +
            "- **قياس أسبوعي:** في نهاية كل أسبوع اسأل: ما الذي تحرّك فعلًا؟\n\n" +
            "> نصيحة: احتفظ بـ 20٪ من وقتك للطوارئ؛ التأخير في المشاريع الصغيرة يأتي دائمًا من التفاصيل.\n\n" +
            "هل تريد أن أبدأ **تنفيذ المرحلة الأولى** الآن؟ اضغط الزر أسفل البطاقة أو حوّل الوضع إلى **وكيل** وسأكتب لك أول مخرَج.",
        },
      ],
    },
    {
      id: "seed-agent",
      title: "تحسين استعلام SQL بطيء",
      mode: "agent",
      createdAt: now - DAY - 2 * HOUR,
      updatedAt: now - DAY - 2 * HOUR + 120_000,
      messages: [
        {
          id: "seed-agent-u1",
          role: "user",
          mode: "agent",
          text: rawSql,
          createdAt: now - DAY - 2 * HOUR,
          status: "done",
        },
        {
          id: "seed-agent-a1",
          role: "assistant",
          mode: "agent",
          createdAt: now - DAY - 2 * HOUR + 45_000,
          status: "done",
          artifacts: [
            {
              kind: "trace",
              title: "خطوات التنفيذ",
              steps: [
                { label: "فهم الاستعلام والجدول المستهدف", detail: "تحليل" },
                { label: "تحديد سبب البطء: فهرس · قراءة · ترقيم", detail: "تشخيص" },
                { label: "كتابة الفهارس والاستعلام البديل", detail: "توليد SQL" },
                { label: "التحقق من النتيجة بخطة التنفيذ", detail: "EXPLAIN ANALYZE" },
              ],
            },
          ],
          text:
            "بطء الاستعلام على جدول بهذا الحجم يكاد يكون دائمًا واحدًا من ثلاثة: فهرس ناقص، قراءة أكثر مما تحتاج، أو ترقيم بعيد. لنبدأ بالحل الأكبر أثرًا:\n\n" +
            sqlCode +
            "\n\n**ما الذي يغيّر الأداء فعلًا؟**\n" +
            "- **الفهرس المركّب:** ترتيب الأعمدة مهم؛ ضع عمود الشرط أولًا وعمود الترتيب ثانيًا حتى يخدم الفهرس " +
            code("WHERE") +
            " و" +
            code("ORDER BY") +
            " معًا.\n" +
            "- **" +
            code("SELECT") +
            " صريح بدل " +
            code("*") +
            ": يقلّل قراءة الصفحات ويمنع إبطال فهرس التغطية.\n" +
            "- **" +
            code("keyset") +
            " بدل " +
            code("OFFSET") +
            ": الصفحة رقم 2000 لا تحتاج قراءة 100 ألف صف قبل عرض 50.\n\n" +
            "### خطوات التحقق\n" +
            "1. شغّل " +
            code("EXPLAIN (ANALYZE, BUFFERS)") +
            " قبل التغيير وبعده.\n" +
            "2. قِس الزمن على نفس البيانات ونفس الشرط.\n" +
            "3. قارن عدد الصفوف المقروءة لا زمن التنفيذ وحده.\n\n" +
            "إن كان 90٪ من استعلاماتك على صفوف حديثة فقط، فهرس جزئي (" +
            code("WHERE created_at > now() - interval '30 days'") +
            ") سيكون أصغر وأسرع. أرسل لي " +
            code("EXPLAIN") +
            " الحالي وسأحدّد لك الفهر المناسب.",
        },
      ],
    },
    {
      id: "seed-phone",
      title: "التحكّم بهاتفك من المحادثة",
      mode: "phone",
      createdAt: now - 9 * HOUR,
      updatedAt: now - 9 * HOUR + 90_000,
      messages: [
        {
          id: "seed-phone-u1",
          role: "user",
          mode: "phone",
          text: rawPhone,
          createdAt: now - 9 * HOUR,
          status: "done",
        },
        {
          id: "seed-phone-a1",
          role: "assistant",
          mode: "phone",
          createdAt: now - 9 * HOUR + 35_000,
          status: "done",
          artifacts: [phoneArtifact],
          text:
            "هذه **نتيجة توضيحية** من المعاينة؛ النتائج الحقيقية تُقرأ من هاتفك داخل تطبيق أندرويد:\n\n" +
            "- **فتح الإعدادات** — ظهرت شاشة إعدادات النظام.\n" +
            "- **قراءة حالة الجهاز** — البطارية 84٪ وتشحن حاليًا، والشبكة Wi‑Fi.\n\n" +
            "داخل التطبيق: أجهّز الإجراءات أولًا، ثم أنتظر ضغطك على **تنفيذ على الهاتف**، فينفّذها النظام ويعيد لي النتيجة. هل أفتح لك إعدادات البطارية تحديدًا أو أرفع الصوت؟",
        },
      ],
    },
    {
      id: "seed-summary",
      title: "تلخيص تقرير المبيعات",
      mode: "agent",
      createdAt: now - 6 * DAY,
      updatedAt: now - 6 * DAY + 70_000,
      messages: [
        {
          id: "seed-summary-u1",
          role: "user",
          mode: "agent",
          text: rawSummary,
          createdAt: now - 6 * DAY,
          status: "done",
        },
        {
          id: "seed-summary-a1",
          role: "assistant",
          mode: "agent",
          createdAt: now - 6 * DAY + 30_000,
          status: "done",
          artifacts: [
            {
              kind: "trace",
              title: "خطوات التنفيذ",
              steps: [
                { label: "قراءة النص وتقسيمه إلى وحدات معنى", detail: "تجزئة" },
                { label: "ترتيب الأفكار بحسب الأهمية", detail: "تحليل" },
                { label: "كتابة الملخص والتحقق من عدم إضافة معلومات", detail: "صياغة" },
              ],
            },
          ],
          text:
            "لخّصتُ التقرير في 5 نقاط رئيسية:\n\n" +
            "1. **نمو المبيعات:** ارتفاع 18٪ في الربع الأول مقارنة بالربع السابق.\n" +
            "2. **ضغط الهامش:** انخفاض هامش الربح من 32٪ إلى 27٪ بسبب تكاليف الشحن.\n" +
            "3. **المنطقة الغربية:** الأعلى نموًا بمبيعات 420 ألف دولار.\n" +
            "4. **المنطقة الشرقية:** تراجع بنسبة 6٪.\n" +
            "5. **التوصية:** إعادة التفاوض مع شركات الشحن وتقليل الخصومات الموسمية.\n\n" +
            "> الخلاصة: النمو حقيقي لكنّ جودته تتراجع؛ معالجة تكلفة الشحن وحدها قد تعيد الهامش إلى مستواه السابق.",
        },
      ],
    },
  ];
}

export const SEED_PLAN_ID = "seed-plan";
export const SEED_AGENT_ID = "seed-agent";
export const SEED_PHONE_ID = "seed-phone";

void MIN;
