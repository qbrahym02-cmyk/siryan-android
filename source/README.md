# الكود المصدري لتطبيق سيريان (React + Vite + Tailwind)

هذا المجلد يحتوي الكود المصدري للواجهة. نسخة البناء الجاهزة للنشر موجودة في جذر المستودع.

```bash
cd source
npm install
npm run dev                # خادم التطوير
npm run build              # ينتج dist/ (index.html مضمّن + ملفات PWA) — انسخه إلى جذر المستودع
node scripts/shots.mjs     # يعيد توليد لقطات المعرض الحقيقية (Playwright) إلى src/assets/screens
node scripts/icons.mjs     # يعيد توليد أيقونات PWA + أيقونات أندرويد
```

المتطلبات: Node.js 20+، و Playwright Chromium للقطات (`npx playwright install chromium`).
