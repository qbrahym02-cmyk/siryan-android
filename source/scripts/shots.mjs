/**
 * سكربت التقاط لقطات حقيقية من واجهة سيريان.
 *
 * - capture (افتراضي): يشغّل خادم التطوير (vite) ويلتقط 9 لقطات إلى src/assets/screens.
 * - check: يشغّل «vite preview» على نسخة الإنتاج ويلتقط لقطات تحقّق إلى /tmp/siryan-check.
 *
 * يمكن توجيه السكربت إلى خادم جاهز عبر BASE_URL (مثال: BASE_URL=http://127.0.0.1:4173).
 */
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SHOT_MODE = process.env.SHOT_MODE === "check" ? "check" : "capture";
const BASE = process.env.BASE_URL || "";
const PORT = Number(process.env.PORT || (SHOT_MODE === "check" ? 4173 : 5173));
const base = BASE || `http://127.0.0.1:${PORT}`;
const OUT = SHOT_MODE === "check" ? "/tmp/siryan-check" : path.join(ROOT, "src/assets/screens");
const KEY = "siryan.v1";
const QUALITY = SHOT_MODE === "check" ? 72 : 78;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let server = null;
let browser = null;

function wire(page, tag) {
  page.on("pageerror", (error) => console.log(`[${tag}] pageerror:`, String(error.message).slice(0, 400)));
  page.on("console", (msg) => {
    if (msg.type() === "error") console.log(`[${tag}] console.error:`, msg.text().slice(0, 400));
  });
}

async function waitForServer() {
  for (let i = 0; i < 100; i++) {
    try {
      const res = await fetch(base, { method: "GET" });
      if (res.ok) return true;
    } catch {
      /* لم يجهز بعد */
    }
    await sleep(400);
  }
  return false;
}

async function newCtx({ tag = "page", viewport, dsf = 1, mobile = false, state, scheme = "light" }) {
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: dsf,
    isMobile: mobile,
    hasTouch: mobile,
    locale: "ar-SA",
    colorScheme: scheme,
    reducedMotion: "reduce",
  });
  if (state) {
    await ctx.addInitScript(
      ({ key, state: initial }) => {
        try {
          if (!localStorage.getItem("__seed_v1")) {
            localStorage.setItem(key, JSON.stringify(initial));
            localStorage.setItem("__seed_v1", "1");
          }
        } catch {
          /* التخزين محظور */
        }
      },
      { key: KEY, state },
    );
  }
  const page = await ctx.newPage();
  wire(page, tag);
  await page.goto(`${base}/#/`, { waitUntil: "domcontentloaded" });
  await page.addStyleTag({
    content:
      "*::-webkit-scrollbar{display:none!important} *{scrollbar-width:none!important} html{scroll-behavior:auto!important}",
  });
  return { ctx, page };
}

async function shot(page, name, wait = 450) {
  fs.mkdirSync(OUT, { recursive: true });
  await page
    .evaluate(() => (document.fonts && document.fonts.ready ? document.fonts.ready.then(() => true) : true))
    .catch(() => {});
  await sleep(wait);
  const file = path.join(OUT, `${name}.jpg`);
  await page.screenshot({ path: file, type: "jpeg", quality: QUALITY });
  console.log("saved", file, `${(fs.statSync(file).size / 1024).toFixed(0)}KB`);
  return file;
}

const SETTINGS = {
  theme: "light",
  skills: ["phone", "code", "plan", "doc", "writing"],
  serverUrl: "",
  lastMode: "agent",
};
const USER = { name: "ليان أحمد", email: "lian@siryan.app" };

function olderConversations(now) {
  const day = 86_400_000;
  const make = (id, title, ago, question, answer) => ({
    id,
    title,
    createdAt: now - ago,
    updatedAt: now - ago,
    mode: "agent",
    messages: [
      { id: `${id}-u`, role: "user", content: question, createdAt: now - ago },
      { id: `${id}-a`, role: "assistant", content: answer, createdAt: now - ago + 1400 },
    ],
  });
  return [
    make("seed-1", "أفكار أسماء لمشروع قهوة مختصة", day * 0.4, "اقترح أسماء لمشروع قهوة مختصة.", "إليك خمسة أسماء مقترحة: **رِواق**، **مِسكة**، **حَبّة**، **ظل النهار**، **سُلاف**."),
    make("seed-2", "تلخيص تقرير المبيعات الشهري", day * 1.2, "لخّص تقرير المبيعات الشهري في خمس نقاط.", "**أبرز النقاط**\n- نمو المبيعات بنسبة 12%.\n- أعلى فئة: القهوة المختصة.\n- تراجع مبيعات الفرع الجانبي.\n- ارتفاع متوسط قيمة الفاتورة.\n- تحسّن هامش الربح."),
    make("seed-3", "أفكار لحملة على إنستغرام", day * 3.2, "أفكار لحملة تسويقية قصيرة على إنستغرام.", "**ثلاث أفكار**\n- سلسلة «خلف الكاونتر».\n- تحدّي وصفة الأسبوع.\n- عرض محدود لأول عشرين متابعًا."),
    make("seed-4", "برنامج رحلة قصيرة إلى إسطنبول", day * 5.4, "اقترح برنامج رحلة قصيرة إلى إسطنبول.", "**اليوم الأول** السلطان أحمد.\n**اليوم الثاني** جولة البوسفور.\n**اليوم الثالث** بازار التوابل."),
    make("seed-5", "خطة إطلاق متجر إلكتروني", day * 11, "خطّط لإطلاق متجر إلكتروني صغير.", "### خطة مختصرة\n- اختيار المنتجات.\n- تجهيز المتجر.\n- حملة إطلاق."),
  ];
}

async function runCapture() {
  const now = Date.now();

  // 1) شاشة الدخول (سطح المكتب)
  {
    const { ctx, page } = await newCtx({
      tag: "login",
      viewport: { width: 1280, height: 800 },
      dsf: 1.5,
      state: { user: null, convs: [], activeId: null, settings: SETTINGS },
    });
    await page.waitForSelector('[data-testid="login-submit"]', { timeout: 20000 });
    await shot(page, "login", 600);
    await ctx.close();
  }

  // 2) جلسة الهاتف: ترحيب → وكيل → قائمة الأوضاع → هاتف → تخطيط
  let saved = null;
  {
    const { ctx, page } = await newCtx({
      tag: "mobile",
      viewport: { width: 390, height: 844 },
      dsf: 2,
      mobile: true,
      state: { user: USER, convs: [], activeId: null, settings: SETTINGS },
    });
    await page.waitForSelector('[data-testid="suggestion-agent-code"]', { timeout: 20000 });
    await shot(page, "welcome", 700);

    await page.click('[data-testid="suggestion-agent-code"]');
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="msg-actions"]').length >= 1, null, {
      timeout: 45000,
    });
    await shot(page, "agent", 700);

    await page.click('header [aria-label="محادثة جديدة"]');
    await page.waitForSelector('[data-testid="suggestion-phone-camera"]', { timeout: 10000 });
    await page.click('[data-testid="mode-button"]');
    await page.waitForSelector('[data-testid="mode-menu"]', { timeout: 10000 });
    await shot(page, "modes", 350);

    await page.click('[data-testid="mode-phone"]');
    await page.fill('[data-testid="composer-input"]', "افتح الكاميرا والتقط صورة شخصية.");
    await page.press('[data-testid="composer-input"]', "Enter");
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="msg-actions"]').length >= 1, null, {
      timeout: 45000,
    });
    await shot(page, "phone", 700);

    await page.click('[data-testid="mode-button"]');
    await page.waitForSelector('[data-testid="mode-menu"]', { timeout: 10000 });
    await page.click('[data-testid="mode-plan"]');
    await page.fill('[data-testid="composer-input"]', "خطّط لإطلاق تطبيق توصيل طلبات خلال 30 يومًا.");
    await page.press('[data-testid="composer-input"]', "Enter");
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="msg-actions"]').length >= 2, null, {
      timeout: 45000,
    });
    await shot(page, "plan", 700);

    saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || "null"), KEY);
    await ctx.close();
  }

  if (!saved) throw new Error("no saved state after mobile session");
  console.log(
    "conversations:",
    JSON.stringify(
      saved.convs.map((c) => ({
        title: c.title,
        messages: c.messages.length,
        artifacts: c.messages.map((m) => m.artifact && m.artifact.kind).filter(Boolean),
      })),
    ),
  );

  const agentConv = saved.convs.find((c) => c.messages.some((m) => m.artifact && m.artifact.kind === "agent"));
  const activeId = agentConv ? agentConv.id : saved.convs[0] && saved.convs[0].id;
  const lightState = {
    user: USER,
    convs: [...saved.convs, ...olderConversations(now)],
    activeId,
    settings: { ...SETTINGS, skills: saved.settings.skills, theme: "light", lastMode: "agent" },
  };

  // 3) الشريط الجانبي على الهاتف
  {
    const { ctx, page } = await newCtx({
      tag: "sidebar",
      viewport: { width: 390, height: 844 },
      dsf: 2,
      mobile: true,
      state: lightState,
    });
    await page.waitForSelector('[data-testid="open-sidebar"]', { timeout: 20000 });
    await page.click('[data-testid="open-sidebar"]');
    await sleep(600);
    await shot(page, "sidebar", 400);
    await page.click('[data-testid="open-skills"]');
    await page.waitForSelector('[data-testid="skills-sheet"]', { timeout: 15000 });
    await shot(page, "skills", 500);
    await ctx.close();
  }

  // 4) الوضع الداكن
  {
    const darkState = { ...lightState, settings: { ...lightState.settings, theme: "dark" } };
    const { ctx, page } = await newCtx({
      tag: "dark",
      viewport: { width: 390, height: 844 },
      dsf: 2,
      mobile: true,
      state: darkState,
      scheme: "dark",
    });
    await page.waitForSelector('[data-testid="msg-actions"]', { timeout: 20000 });
    await shot(page, "dark", 800);
    await ctx.close();
  }

  // 5) سطح المكتب
  {
    const { ctx, page } = await newCtx({
      tag: "desktop",
      viewport: { width: 1280, height: 800 },
      dsf: 1.5,
      state: lightState,
    });
    await page.waitForSelector('[data-testid="msg-actions"]', { timeout: 20000 });
    await shot(page, "desktop", 800);
    await ctx.close();
  }
}

async function runCheck() {
  // 1) معرض الواجهة على نسخة الإنتاج (سطح المكتب + الهاتف)
  const desk = await newCtx({
    tag: "showcase",
    viewport: { width: 1280, height: 900 },
    state: { user: null, convs: [], activeId: null, settings: SETTINGS },
  });
  await desk.page.goto(`${base}/#/showcase`, { waitUntil: "domcontentloaded" });
  await desk.page.waitForSelector('[data-testid="showcase"]', { timeout: 25000 }).catch(() => console.log("showcase: selector not found"));
  await shot(desk.page, "showcase-top");
  fs.mkdirSync(OUT, { recursive: true });
  await sleep(400);
  await desk.page.screenshot({ path: path.join(OUT, "showcase-full.jpg"), fullPage: true, type: "jpeg", quality: 68 });
  console.log("saved showcase-full.jpg");

  // عارض اللقطات: فتح لقطة ثم الإغلاق
  await desk.page.evaluate(() => window.scrollTo(0, 0));
  await desk.page.click('[data-testid="shot-welcome"]');
  await desk.page.waitForSelector('[data-testid="lightbox"]', { timeout: 8000 });
  await shot(desk.page, "showcase-lightbox", 500);
  await desk.page.click('[data-testid="lightbox-close"]');
  await sleep(250);
  console.log("lightbox closed:", (await desk.page.locator('[data-testid="lightbox"]').count()) === 0);

  // أقسام الصفحة: التحميل والأسئلة
  await desk.page.getByRole("button", { name: "التحميل", exact: true }).first().click();
  await sleep(900);
  await shot(desk.page, "showcase-download", 500);
  console.log("apk ready flag:", await desk.page.locator('[data-testid="download-apk-pending"]').count());
  await desk.page.getByRole("button", { name: "الأسئلة", exact: true }).click();
  await sleep(900);
  await shot(desk.page, "showcase-faq", 500);
  console.log("faq items:", await desk.page.locator('[data-testid="showcase-faq"] details').count());
  await desk.ctx.close();

  const mob = await newCtx({
    tag: "showcase-m",
    viewport: { width: 390, height: 844 },
    dsf: 2,
    mobile: true,
    state: { user: null, convs: [], activeId: null, settings: SETTINGS },
  });
  await mob.page.goto(`${base}/#/showcase`, { waitUntil: "domcontentloaded" });
  await mob.page.waitForSelector('[data-testid="showcase"]', { timeout: 25000 }).catch(() => {});
  await shot(mob.page, "showcase-mobile");
  await mob.ctx.close();

  // 2) التطبيق الفعلي في نسخة الإنتاج: محادثة وكيل حقيقية بالكامل
  const app = await newCtx({
    tag: "prod-app",
    viewport: { width: 390, height: 844 },
    dsf: 2,
    mobile: true,
    state: { user: { name: "ضيف", email: "", guest: true }, convs: [], activeId: null, settings: SETTINGS },
  });
  await app.page.waitForSelector('[data-testid="suggestion-agent-code"]', { timeout: 20000 });
  await shot(app.page, "prod-welcome");
  await app.page.click('[data-testid="suggestion-agent-code"]');
  await app.page.waitForFunction(() => document.querySelectorAll('[data-testid="msg-actions"]').length >= 1, null, {
    timeout: 45000,
  });
  await shot(app.page, "prod-agent");
  await app.ctx.close();
}

try {
  if (!BASE) {
    const viteBin = path.join(ROOT, "node_modules/vite/bin/vite.js");
    const args =
      SHOT_MODE === "check"
        ? [viteBin, "preview", "--port", String(PORT), "--strictPort", "--host", "127.0.0.1"]
        : [viteBin, "--port", String(PORT), "--strictPort", "--host", "127.0.0.1"];
    server = spawn(process.execPath, args, { cwd: ROOT, stdio: "ignore" });
  }
  const ready = await waitForServer();
  if (!ready) throw new Error(`الخادم لم يبدأ على ${base}`);
  browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"] });
  if (SHOT_MODE === "check") await runCheck();
  else await runCapture();
  console.log("DONE", SHOT_MODE);
} catch (error) {
  console.error("SHOTS_FAILED", error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close().catch(() => {});
  if (server) server.kill("SIGTERM");
  await sleep(200);
  process.exit(process.exitCode ?? 0);
}
