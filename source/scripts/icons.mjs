/**
 * توليد أيقونات التطبيق (PWA + أندرويد) من شعار سيريان نفسه باستخدام المتصفح.
 * يكتب إلى: src/assets/icons-for-public/ (تُنسخ إلى public/) و android-icons/ (تُنسخ إلى مشروع أندرويد).
 */
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PWA_OUT = path.join(ROOT, "public");
const ANDROID_OUT = path.join(ROOT, "../android/app/src/main/res");

const S_PATH =
  "M42 21c-3.5-3-8.5-4-12.5-1.8-4.8 2.6-5.4 7.8-2 10.5 3.5 2.8 9.4 2.7 13 5 4 2.5 3.7 7.4-.3 9.3-4 2-9.6 1.3-13.7-1.7";

function html({ size, rounded = 0.28, fullBleed = false, glow = true }) {
  const r = fullBleed ? 0 : size * rounded;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;padding:0;background:transparent}
  .wrap{width:${size}px;height:${size}px;display:grid;place-items:center;background:transparent}
  .tile{position:relative;width:${size}px;height:${size}px;border-radius:${r}px;overflow:hidden;
    background:linear-gradient(140deg,#0c6b5e 0%,#18a18c 46%,#e0b45c 100%);display:grid;place-items:center}
  ${glow ? `.tile:after{content:"";position:absolute;inset:0;background:radial-gradient(120% 100% at 18% 12%,rgba(255,255,255,.28),transparent 55%)}` : ""}
  svg{width:${Math.round(size * (fullBleed ? 0.56 : 0.66))}px;height:${Math.round(size * (fullBleed ? 0.56 : 0.66))}px;position:relative;z-index:1}
  </style></head><body><div class="wrap"><div class="tile">
  <svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round"><path d="${S_PATH}"/></svg>
  </div></div></body></html>`;
}

function androidForeground() {
  return `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <group android:translateX="28" android:translateY="29" android:scaleX="0.82" android:scaleY="0.82">
        <path
            android:pathData="${S_PATH}"
            android:strokeColor="#FFFFFF"
            android:strokeWidth="6.5"
            android:strokeLineCap="round"
            android:strokeLineJoin="round"
            android:fillColor="#00000000" />
    </group>
</vector>
`;
}

const RES = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#0F7A6B</color>
    <color name="siryan_bg">#F5F3EE</color>
</resources>
`;

const ADAPTIVE = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
`;

async function render(browser, outPath, opts) {
  const page = await browser.newPage({ viewport: { width: opts.size, height: opts.size }, deviceScaleFactor: 1 });
  await page.setContent(html(opts));
  await page.screenshot({ path: outPath, type: "png", omitBackground: true });
  await page.close();
  console.log("icon", outPath, `${(fs.statSync(outPath).size / 1024).toFixed(1)}KB`);
}

const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
try {
  fs.mkdirSync(PWA_OUT, { recursive: true });
  await render(browser, path.join(PWA_OUT, "icon-512.png"), { size: 512 });
  await render(browser, path.join(PWA_OUT, "icon-192.png"), { size: 192 });
  await render(browser, path.join(PWA_OUT, "icon-180.png"), { size: 180 });
  await render(browser, path.join(PWA_OUT, "icon-maskable-512.png"), { size: 512, fullBleed: true });
  await render(browser, path.join(PWA_OUT, "favicon.png"), { size: 96 });

  // أندرويد
  const mipmaps = [
    ["mdpi", 48],
    ["hdpi", 72],
    ["xhdpi", 96],
    ["xxhdpi", 144],
    ["xxxhdpi", 192],
  ];
  for (const [density, size] of mipmaps) {
    const dir = path.join(ANDROID_OUT, `mipmap-${density}`);
    fs.mkdirSync(dir, { recursive: true });
    await render(browser, path.join(dir, "ic_launcher.png"), { size, rounded: 0.24 });
    await render(browser, path.join(dir, "ic_launcher_round.png"), { size, rounded: 0.5 });
  }
  const anydpi = path.join(ANDROID_OUT, "mipmap-anydpi-v26");
  const drawable = path.join(ANDROID_OUT, "drawable");
  const values = path.join(ANDROID_OUT, "values");
  for (const dir of [anydpi, drawable, values]) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(anydpi, "ic_launcher.xml"), ADAPTIVE);
  fs.writeFileSync(path.join(anydpi, "ic_launcher_round.xml"), ADAPTIVE);
  fs.writeFileSync(path.join(drawable, "ic_launcher_foreground.xml"), androidForeground());
  fs.writeFileSync(path.join(values, "colors.xml"), RES);
  console.log("DONE icons");
} finally {
  await browser.close();
}
