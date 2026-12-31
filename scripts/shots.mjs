/**
 * يلتقط لقطات حقيقية من التطبيق (هاتف 390×844 @2x + سطح مكتب 1440×900)
 * ثم يحفظها في src/assets/screens ليُدمجها البناء في المعرض.
 *
 * التشغيل:  npm run build && node scripts/shots.mjs
 * (يجب أن يكون الموقع المبني مُخدَّمًا على BASE_URL)
 */
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL || "http://127.0.0.1:4180";
const OUT = path.resolve("src/assets/screens");
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ headless: true });

const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  locale: "ar-DZ",
  colorScheme: "dark",
  hasTouch: true,
  isMobile: true,
  userAgent:
    "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36",
});
const page = await mobile.newPage();
page.on("pageerror", (e) => console.log("[pageerror]", e.message));
page.on("console", (m) => {
  if (m.type() === "error") console.log("[console.error]", m.text());
});

const save = async (name, quality = 84) => {
  await page.screenshot({ path: path.join(OUT, name + ".jpg"), type: "jpeg", quality });
  console.log("✓", name + ".jpg");
};

const topOfChat = async () => {
  await page.evaluate(() => {
    const el = document.querySelector(".chat-scroll");
    if (el) el.scrollTop = 0;
  });
  await page.waitForTimeout(250);
};

/* 1) شاشة الدخول */
await page.goto(BASE + "/#/", { waitUntil: "load" });
await page.waitForTimeout(1000);
await save("login", 86);

/* 2) دخول بالتجربة السريعة → شاشة البداية */
await page.getByRole("button", { name: /تجربة سريعة كضيف/ }).click();
await page.waitForTimeout(1000);
await save("welcome");

/* 3) المحادثات التوضيحية */
const demos = [
  ["plan", "plan"],
  ["agent", "agent"],
  ["phone", "phone"],
  ["modes", "modes"],
  ["sidebar", "sidebar"],
  ["skills", "skills"],
  ["settings", "settings"],
];
for (const [demo, name] of demos) {
  await page.goto(`${BASE}/#/?demo=${demo}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1300);
  if (demo === "plan" || demo === "agent" || demo === "phone") await topOfChat();
  if (demo === "skills") {
    await page.waitForTimeout(300);
  }
  await save(name);
}

/* 4) سطح المكتب */
const desktop = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  locale: "ar-DZ",
  colorScheme: "dark",
  storageState: await mobile.storageState(),
});
const dp = await desktop.newPage();
await dp.goto(`${BASE}/#/?demo=chat`, { waitUntil: "load" });
await dp.waitForTimeout(1400);
await dp.evaluate(() => {
  const el = document.querySelector(".chat-scroll");
  if (el) el.scrollTop = 0;
});
await dp.waitForTimeout(300);
await dp.screenshot({ path: path.join(OUT, "desktop.jpg"), type: "jpeg", quality: 86 });
console.log("✓ desktop.jpg");

await browser.close();
