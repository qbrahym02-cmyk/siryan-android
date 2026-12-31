/**
 * اختبار تكامل لواجهة سِريان مع جسر أندرويد (SiryanNative).
 * يحاكي الجسر في المتصفح ويتحقّق من: قراءة حالة الجهاز، أوضاع المحادثة، بطاقة الإجراء،
 * تنفيذ الأوامر على الجهاز، والتحديث عن بُعد.
 *
 * التشغيل: npm run build && node scripts/e2e.mjs   (أو BASE_URL=http://… node scripts/e2e.mjs)
 */
import { chromium } from "playwright";

const BASE = process.env.BASE_URL || "http://127.0.0.1:4180";
const results = [];
const check = (name, cond, extra = "") => {
  results.push({ name, ok: !!cond, extra });
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`);
};

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  locale: "ar-DZ",
  hasTouch: true,
  isMobile: true,
});
await ctx.addInitScript(() => {
  const calls = [];
  window.__calls = calls;
  window.SiryanNative = {
    deviceInfo: () => {
      calls.push(["deviceInfo"]);
      return JSON.stringify({
        model: "Redmi Note 12",
        android: "14",
        battery: 73,
        charging: false,
        network: "Wi‑Fi",
        storage: "41 غيغابايت متاحة من 128",
      });
    },
    openUrl: (u) => {
      calls.push(["openUrl", u]);
      return "OK|فُتح الرابط في المتصفح";
    },
    share: (t) => {
      calls.push(["share", t]);
      return "OK|ظهرت قائمة المشاركة";
    },
    openApp: (n) => {
      calls.push(["openApp", n]);
      if (n === "com.android.settings") return "OK|فُتحت الإعدادات";
      return "ERR|لم أجد تطبيقًا باسم «" + n + "» على هذا الهاتف";
    },
    vibrate: (ms) => {
      calls.push(["vibrate", ms]);
      return "OK|اهتزاز " + ms + " ملّي ثانية";
    },
    torch: (on) => {
      calls.push(["torch", on]);
      return on ? "OK|الفلاش مضاء" : "OK|الفلاش مُطفأ";
    },
    volume: (c) => {
      calls.push(["volume", c]);
      return "OK|مستوى صوت الوسائط 8 من 15";
    },
    httpGet: (url) => {
      calls.push(["httpGet", url]);
      return JSON.stringify({
        version: "3.1.0",
        codename: "اختبار",
        notes: "ملاحظات إصدار تجريبي.",
        android: { url: "https://example.com/siryan-android.apk", size: "1.2 ميغابايت" },
      });
    },
  };
});

const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});

await page.goto(BASE + "/#/", { waitUntil: "load" });
await page.waitForTimeout(900);

/* 1) الدخول */
await page.getByRole("button", { name: /تجربة سريعة كضيف/ }).click();
await page.waitForTimeout(800);
check("الدخول بالتجربة السريعة يفتح المحادثة", await page.locator("#composer-input").isVisible());

/* 2) التحديث عن بُعد عبر الجسر (httpGet) */
const banner = await page.getByText(/إصدار جديد 3\.1\.0 جاهز/).first().isVisible().catch(() => false);
const calls1 = await page.evaluate(() => window.__calls);
check("فحص التحديث يستدعي httpGet عبر الجسر", calls1.some((c) => c[0] === "httpGet"), JSON.stringify(calls1.filter((c) => c[0] === "httpGet")));
check("شريط التحديث يظهر عند وجود إصدار أحدث", banner);

/* 3) قراءة حالة الجهاز الحقيقية */
check("قراءة حالة الجهاز تُستدعى عند التشغيل", calls1.some((c) => c[0] === "deviceInfo"));

/* 4) الشريط الجانبي يعرض شارة «أندرويد» */
await page.getByRole("button", { name: /القائمة والمحادثات/ }).click();
await page.waitForTimeout(500);
const drawerText = await page.locator("aside[role=dialog]").innerText();
check("الشريط الجانبي يظهر شارة أندرويد", drawerText.includes("أندرويد"));
check("عدّاد المهارات يظهر في الشريط", /557 مهارة/.test(drawerText), drawerText.split("\n").find((l) => l.includes("مهارة")) || "");
await page.getByRole("button", { name: "إغلاق القائمة" }).click();
await page.waitForTimeout(450);

/* 5) وضع الهاتف: تشغيل الفلاش عبر الجسر */
await page.getByRole("button", { name: /اختيار الوضع أو إرفاق ملف/ }).click();
await page.getByRole("menuitemradio", { name: /هاتف/ }).click();
await page.waitForTimeout(350);
check("تبديل الوضع إلى هاتف يغيّر placeholder", (await page.locator("#composer-input").getAttribute("placeholder"))?.includes("هاتفك"));

await page.locator("#composer-input").fill("torch on");
await page.getByRole("button", { name: "إرسال الرسالة" }).click();
const execBtn = page.getByRole("button", { name: /تنفيذ على الهاتف/ });
await execBtn.waitFor({ state: "visible", timeout: 6000 });
check("بطاقة الإجراء تنتظر الموافقة (بلا تنفيذ تلقائي)", !(await page.evaluate(() => window.__calls.some((c) => c[0] === "torch"))));

await execBtn.click();
await page.waitForTimeout(1500);
const calls2 = await page.evaluate(() => window.__calls);
check("الضغط على «تنفيذ على الهاتف» يستدعي torch(true)", calls2.some((c) => c[0] === "torch" && c[1] === true));
const bodyText = await page.locator("main").innerText();
check("نتيجة الجسر تظهر في البطاقة", bodyText.includes("الفلاش مضاء"));
check("بطاقة الإجراء تُعلَّم «تم التنفيذ»", bodyText.includes("تم التنفيذ"));

/* 6) فتح تطبيق غير مثبّت: يجب ألا يُدّعى النجاح */
await page.locator("#composer-input").fill("افتح تطبيقا اسمه زقزوق");
await page.getByRole("button", { name: "إرسال الرسالة" }).click();
const execBtn2 = page.getByRole("button", { name: /تنفيذ على الهاتف/ }).last();
await execBtn2.waitFor({ state: "visible", timeout: 6000 });
await execBtn2.click();
await page.waitForTimeout(1400);
const bodyText2 = await page.locator("main").innerText();
check("فشل الجسر يظهر كفشل لا كنجاح", bodyText2.includes("لم أجد تطبيقًا باسم") || bodyText2.includes("فشل"));

/* 7) وضع الهاتف + معلومات الجهاز */
await page.locator("#composer-input").fill("أخبرني عن بطارية هاتفي والتخزين");
await page.getByRole("button", { name: "إرسال الرسالة" }).click();
await page.waitForTimeout(1600);
const bodyText3 = await page.locator("main").innerText();
check("بطاقة حالة الجهاز تعرض نموذج الجهاز", bodyText3.includes("Redmi Note 12"));
check("بطاقة حالة الجهاز تُعلَن كقراءة حيّة", bodyText3.includes("قراءة حيّة من النظام"));

/* 8) وضع التخطيط: بطاقة خطة + زر ابدأ التنفيذ */
await page.getByRole("button", { name: /اختيار الوضع أو إرفاق ملف/ }).click();
await page.getByRole("menuitemradio", { name: /تخطيط/ }).click();
await page.locator("#composer-input").fill("أريد خطة لإطلاق متجر إلكتروني صغير");
await page.getByRole("button", { name: "إرسال الرسالة" }).click();
await page.waitForTimeout(1500);
const bodyText4 = await page.locator("main").innerText();
check("وضع التخطيط يولّد بطاقة خطة", bodyText4.includes("خطة إطلاق") || bodyText4.includes("خطة عمل"));
check("بطاقة الخطة فيها زر ابدأ التنفيذ", (await page.getByRole("button", { name: /ابدأ التنفيذ/ }).count()) > 0);

/* 9) وضع الوكيل: خطوات تنفيذ ثم كود */
await page.getByRole("button", { name: /اختيار الوضع أو إرفاق ملف/ }).click();
await page.getByRole("menuitemradio", { name: /وكيل/ }).click();
await page.locator("#composer-input").fill("اكتب لي دالة Python لتنظيف CSV");
await page.getByRole("button", { name: "إرسال الرسالة" }).click();
await page.waitForTimeout(2000);
const agentText = await page.locator("main").innerText();
check("وضع الوكيل يعرض خطوات التنفيذ", agentText.includes("خطوات التنفيذ"));
check("وضع الوكيل يكتب كودًا مع زر نسخ", agentText.includes("نسخ") && agentText.includes("def clean_csv"));

/* 10) الاستمرارية بعد إعادة التحميل */
await page.reload({ waitUntil: "load" });
await page.waitForTimeout(900);
const afterReload = await page.locator("main").innerText();
check("المحادثات تبقى بعد إعادة التحميل", afterReload.includes("اكتب لي دالة Python") || afterReload.includes("خطة"));
check("وضع الوكيل محفوظ بعد إعادة التحميل", !afterReload.includes("محادثة جديدة"));

/* 11) بلا أخطاء JavaScript */
check("بلا أخطاء JavaScript في الصفحة", errors.length === 0, errors.slice(0, 2).join(" | "));

await browser.close();

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} اختبارًا ناجحًا`);
if (failed.length) {
  console.log("فشل:", failed.map((f) => f.name).join(" · "));
  process.exit(1);
}
