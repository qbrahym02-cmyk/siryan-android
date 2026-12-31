package com.siryan.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Color;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.media.AudioManager;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.StatFs;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.telephony.TelephonyManager;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONObject;

import java.util.List;
import java.util.Locale;

/**
 * غلاف سِريان الأصلي (v3.x):
 *  - يعرض نسخة الويب المضمّنة في assets/www (ملف واحد مضمّن).
 *  - يوفّر جسرًا حقيقيًا للتحكّم بالهاتف باسم SiryanNative.
 *  - يقرأ ملف الإصدار عن بُعد ليعمل التحديث التلقائي (httpGet).
 *  - يحفظ الجلسة ويستعيد التمرير، ويدعم زر الرجوع ورفع الملفات وأذونات الكاميرا/الميكروفون.
 */
public class MainActivity extends Activity {

    private static final String START_URL = "file:///android_asset/www/index.html";
    private static final String ASSET_PREFIX = "file:///android_asset/www/";
    private static final int REQ_PERMS = 4101;
    private static final int REQ_FILE = 4102;
    private static final int BG = 0xFF08090C;

    private WebView webView;
    private TextView overlay;
    private ValueCallback<Uri[]> filePathCallback;
    private PermissionRequest pendingPermission;

    private final Handler ui = new Handler(Looper.getMainLooper());

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(BG);

        webView = new WebView(this);
        WebSettings ws = webView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setMediaPlaybackRequiresUserGesture(false);
        ws.setAllowFileAccess(true);
        ws.setAllowContentAccess(true);
        ws.setSupportZoom(false);
        ws.setBuiltInZoomControls(false);
        ws.setDisplayZoomControls(false);
        ws.setLoadWithOverviewMode(false);
        ws.setUseWideViewPort(true);
        ws.setTextZoom(100);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        ws.setCacheMode(WebSettings.LOAD_DEFAULT);
        ws.setJavaScriptCanOpenWindowsAutomatically(false);
        ws.setUserAgentString(ws.getUserAgentString() + " SiryanApp/3.0.0");

        webView.setBackgroundColor(BG);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
        webView.addJavascriptInterface(new Bridge(), "SiryanNative");

        overlay = new TextView(this);
        overlay.setText("سِريان\nجارٍ التحميل…");
        overlay.setTextColor(0xFFA3A1AB);
        overlay.setTextSize(15f);
        overlay.setGravity(Gravity.CENTER);
        overlay.setBackgroundColor(BG);

        root.addView(webView, new FrameLayout.LayoutParams(-1, -1));
        root.addView(overlay, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            getWindow().setStatusBarColor(BG);
            getWindow().setNavigationBarColor(BG);
        }

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleUrl(request.getUrl() == null ? "" : request.getUrl().toString());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleUrl(url == null ? "" : url);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (overlay != null) overlay.setVisibility(View.GONE);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (overlay != null && request != null && request.isForMainFrame()) {
                    overlay.setVisibility(View.VISIBLE);
                    overlay.setText("تعذّر تحميل الواجهة\nاسحب للأسفل أو أعد فتح التطبيق");
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                boolean needsCamera = false;
                for (String res : request.getResources()) {
                    if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)) needsCamera = true;
                }
                boolean cameraGranted = checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
                boolean micGranted = checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
                if ((needsCamera && !cameraGranted) || !micGranted) {
                    pendingPermission = request;
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            requestPermissions(new String[]{Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO}, REQ_PERMS);
                        }
                    });
                    return;
                }
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        request.grant(request.getResources());
                    }
                });
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = callback;
                try {
                    Intent intent = params.createIntent();
                    if (intent == null) {
                        intent = new Intent(Intent.ACTION_GET_CONTENT);
                        intent.addCategory(Intent.CATEGORY_OPENABLE);
                        intent.setType("*/*");
                    }
                    startActivityForResult(Intent.createChooser(intent, "اختر ملفًا"), REQ_FILE);
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT) {
            boolean debuggable = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
            if (debuggable) WebView.setWebContentsDebuggingEnabled(true);
        }

        if (savedInstanceState != null) {
            if (webView.restoreState(savedInstanceState) == null) webView.loadUrl(START_URL);
            else overlay.setVisibility(View.GONE);
        } else {
            webView.loadUrl(START_URL);
        }
    }

    /** الروابط الخارجية تُفتح في المتصفح، وأصول التطبيق تبقى داخل WebView. */
    private boolean handleUrl(String url) {
        if (url == null || url.isEmpty()) return false;
        if (url.startsWith(ASSET_PREFIX) || url.startsWith("about:") || url.startsWith("blob:") || url.startsWith("data:")) {
            return false;
        }
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(intent);
        } catch (Exception e) {
            Toast.makeText(this, "تعذّر فتح الرابط", Toast.LENGTH_SHORT).show();
        }
        return true;
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_PERMS && pendingPermission != null) {
            boolean ok = true;
            for (int r : grantResults) if (r != PackageManager.PERMISSION_GRANTED) ok = false;
            final PermissionRequest req = pendingPermission;
            pendingPermission = null;
            if (ok) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        req.grant(req.getResources());
                    }
                });
            } else {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        req.deny();
                        Toast.makeText(MainActivity.this, "لم يُمنح الإذن — بعض الميزات تحتاج الكاميرا أو الميكروفون", Toast.LENGTH_LONG).show();
                    }
                });
            }
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_FILE) {
            if (filePathCallback == null) return;
            Uri[] results = null;
            if (resultCode == RESULT_OK && data != null) {
                try {
                    results = webkitFiles(data);
                } catch (Exception e) {
                    results = null;
                }
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    private Uri[] webkitFiles(Intent data) {
        if (data.getClipData() != null) {
            int n = data.getClipData().getItemCount();
            Uri[] out = new Uri[n];
            for (int i = 0; i < n; i++) out[i] = data.getClipData().getItemAt(i).getUri();
            return out;
        }
        return data.getData() == null ? null : new Uri[]{data.getData()};
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (webView != null) webView.onPause();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("SiryanNative");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    /* ─────────────────────── الجسر الأصلي ─────────────────────── */

    private static String ok(String msg) {
        return "OK|" + msg;
    }

    private static String err(String msg) {
        return "ERR|" + msg;
    }

    private class Bridge {

        @JavascriptInterface
        public String deviceInfo() {
            JSONObject o = new JSONObject();
            try {
                o.put("model", (Build.MANUFACTURER + " " + Build.MODEL).trim());
                o.put("android", Build.VERSION.RELEASE);
                o.put("sdk", Build.VERSION.SDK_INT);

                int pct = -1;
                boolean charging = false;
                try {
                    BatteryManager bm = (BatteryManager) getSystemService(Context.BATTERY_SERVICE);
                    if (bm != null) pct = bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY);
                    Intent b = registerReceiver(null, new android.content.IntentFilter(Intent.ACTION_BATTERY_CHANGED));
                    if (b != null) {
                        int status = b.getIntExtra(BatteryManager.EXTRA_STATUS, -1);
                        charging = status == BatteryManager.BATTERY_STATUS_CHARGING || status == BatteryManager.BATTERY_STATUS_FULL;
                        if (pct < 0) {
                            int level = b.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
                            int scale = b.getIntExtra(BatteryManager.EXTRA_SCALE, -1);
                            if (level >= 0 && scale > 0) pct = Math.round(level * 100f / scale);
                        }
                    }
                } catch (Exception ignored) {
                }
                if (pct >= 0) o.put("battery", pct);
                o.put("charging", charging);
                o.put("network", networkLabel());
                o.put("storage", storageLabel());
            } catch (Exception e) {
                // يُعيد ما تجمّع
            }
            return o.toString();
        }

        @JavascriptInterface
        public String openUrl(String url) {
            try {
                if (url == null) return err("لا يوجد رابط");
                String u = url.trim();
                if (!(u.startsWith("http://") || u.startsWith("https://") || u.startsWith("mailto:") || u.startsWith("tel:"))) {
                    u = "https://" + u;
                }
                Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(u));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(intent);
                return ok("فُتح الرابط في المتصفح");
            } catch (Exception e) {
                return err("تعذّر فتح الرابط");
            }
        }

        @JavascriptInterface
        public String share(String text) {
            try {
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType("text/plain");
                send.putExtra(Intent.EXTRA_SUBJECT, "سِريان");
                send.putExtra(Intent.EXTRA_TEXT, text == null ? "" : text);
                Intent chooser = Intent.createChooser(send, "مشاركة عبر");
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(chooser);
                return ok("ظهرت قائمة المشاركة");
            } catch (Exception e) {
                return err("تعذّرت المشاركة");
            }
        }

        @JavascriptInterface
        public String openApp(String name) {
            try {
                if (name == null || name.trim().isEmpty()) return err("لم يُحدَّد التطبيق");
                String q = name.trim();
                String ql = q.toLowerCase(Locale.ROOT);

                PackageManager pm = getPackageManager();

                // 1) اسم حزمة مباشر
                if (ql.contains(".")) {
                    Intent direct = pm.getLaunchIntentForPackage(q);
                    if (direct != null) {
                        direct.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(direct);
                        return ok("فُتح " + q);
                    }
                }

                // 2) الإعدادات لها Intent خاص (لا تملك نشاط إطلاق على كل الأجهزة)
                if (ql.contains("اعدادات") || ql.contains("إعدادات") || ql.contains("settings")) {
                    Intent settingsIntent = new Intent(Settings.ACTION_SETTINGS);
                    settingsIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(settingsIntent);
                    return ok("فُتحت الإعدادات");
                }

                // 3) اختصارات شائعة لأسماء عربية
                String pkg = knownPackage(ql);
                if (pkg != null) {
                    Intent known = pm.getLaunchIntentForPackage(pkg);
                    if (known != null) {
                        known.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(known);
                        return ok("فُتح " + q);
                    }
                }

                // 4) البحث في التطبيقات المثبّتة بالاسم الظاهر
                Intent main = new Intent(Intent.ACTION_MAIN);
                main.addCategory(Intent.CATEGORY_LAUNCHER);
                List<ResolveInfo> apps = pm.queryIntentActivities(main, 0);
                ResolveInfo best = null;
                int bestScore = 0;
                for (ResolveInfo ri : apps) {
                    String label = String.valueOf(ri.loadLabel(pm)).toLowerCase(Locale.ROOT);
                    String act = ri.activityInfo.name.toLowerCase(Locale.ROOT);
                    int score = 0;
                    if (label.equals(ql)) score = 100;
                    else if (label.startsWith(ql) || ql.startsWith(label)) score = 80;
                    else if (label.contains(ql) || ql.contains(label)) score = 60;
                    else if (act.contains(ql)) score = 40;
                    if (score > bestScore) {
                        bestScore = score;
                        best = ri;
                    }
                }
                if (best != null) {
                    Intent launch = new Intent(Intent.ACTION_MAIN);
                    launch.addCategory(Intent.CATEGORY_LAUNCHER);
                    launch.setClassName(best.activityInfo.packageName, best.activityInfo.name);
                    launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(launch);
                    return ok("فُتح " + best.loadLabel(pm));
                }
                return err("لم أجد تطبيقًا باسم «" + q + "» على هذا الهاتف");
            } catch (Exception e) {
                return err("تعذّر فتح التطبيق");
            }
        }

        @JavascriptInterface
        public String vibrate(int ms) {
            try {
                Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                if (v == null || !v.hasVibrator()) return err("الجهاز لا يدعم الاهتزاز");
                int d = Math.max(10, Math.min(ms <= 0 ? 300 : ms, 2000));
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    v.vibrate(VibrationEffect.createOneShot(d, VibrationEffect.DEFAULT_AMPLITUDE));
                } else {
                    v.vibrate(d);
                }
                return ok("اهتزاز " + d + " ملّي ثانية");
            } catch (Exception e) {
                return err("تعذّر الاهتزاز");
            }
        }

        @JavascriptInterface
        public String torch(boolean on) {
            try {
                CameraManager cm = (CameraManager) getSystemService(Context.CAMERA_SERVICE);
                if (cm == null) return err("لا تتوفّر خدمة الكاميرا");
                String target = null;
                for (String id : cm.getCameraIdList()) {
                    Boolean has = cm.getCameraCharacteristics(id).get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
                    Integer facing = cm.getCameraCharacteristics(id).get(CameraCharacteristics.LENS_FACING);
                    if (has != null && has) {
                        target = id;
                        if (facing != null && facing == CameraCharacteristics.LENS_FACING_BACK) break;
                    }
                }
                if (target == null) return err("لا يوجد فلاش في هذا الجهاز");
                cm.setTorchMode(target, on);
                return ok(on ? "الفلاش مضاء" : "الفلاش مُطفأ");
            } catch (Exception e) {
                return err("تعذّر التحكّم بالفلاش");
            }
        }

        @JavascriptInterface
        public String volume(String cmd) {
            try {
                AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
                if (am == null) return err("لا تتوفّر خدمة الصوت");
                int stream = AudioManager.STREAM_MUSIC;
                String c = cmd == null ? "" : cmd.toLowerCase(Locale.ROOT);
                if ("mute".equals(c)) {
                    am.setStreamVolume(stream, 0, 0);
                } else if ("down".equals(c)) {
                    am.adjustStreamVolume(stream, AudioManager.ADJUST_LOWER, 0);
                } else {
                    am.adjustStreamVolume(stream, AudioManager.ADJUST_RAISE, 0);
                }
                int cur = am.getStreamVolume(stream);
                int max = am.getStreamMaxVolume(stream);
                if ("mute".equals(c)) return ok("تم كتم صوت الوسائط");
                return ok("مستوى صوت الوسائط " + cur + " من " + max);
            } catch (Exception e) {
                return err("تعذّر ضبط الصوت");
            }
        }

        @JavascriptInterface
        public String httpGet(String url) {
            java.net.HttpURLConnection c = null;
            try {
                if (url == null || !(url.startsWith("http://") || url.startsWith("https://"))) return err("رابط غير صالح");
                c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
                c.setConnectTimeout(8000);
                c.setReadTimeout(8000);
                c.setInstanceFollowRedirects(true);
                c.setRequestProperty("Accept", "application/json");
                c.setRequestProperty("Cache-Control", "no-cache");
                int code = c.getResponseCode();
                if (code < 200 || code >= 300) return err("HTTP " + code);
                java.io.InputStream in = c.getInputStream();
                java.io.ByteArrayOutputStream bos = new java.io.ByteArrayOutputStream();
                byte[] buf = new byte[4096];
                int n;
                int total = 0;
                while ((n = in.read(buf)) > 0) {
                    bos.write(buf, 0, n);
                    total += n;
                    if (total > 262144) break;
                }
                in.close();
                return new String(bos.toByteArray(), "UTF-8");
            } catch (Exception e) {
                return err(e.getClass().getSimpleName());
            } finally {
                if (c != null) c.disconnect();
            }
        }
    }

    private static String knownPackage(String ql) {
        if (ql.contains("يوتيوب") || ql.contains("youtube")) return "com.google.android.youtube";
        if (ql.contains("واتساب") || ql.contains("whatsapp")) return "com.whatsapp";
        if (ql.contains("انستغرام") || ql.contains("انستقرام") || ql.contains("instagram")) return "com.instagram.android";
        if (ql.contains("تلجرام") || ql.contains("تيليجرام") || ql.contains("telegram")) return "org.telegram.messenger";
        if (ql.contains("فيسبوك") || ql.contains("facebook")) return "com.facebook.katana";
        if (ql.contains("كروم") || ql.contains("chrome")) return "com.android.chrome";
        if (ql.contains("خرائط") || ql.contains("maps")) return "com.google.android.apps.maps";
        if (ql.contains("جيميل") || ql.contains("gmail")) return "com.google.android.gm";
        if (ql.contains("كاميرا") || ql.contains("camera")) return "com.android.camera2";
        if (ql.contains("حاسبه") || ql.contains("حاسبة") || ql.contains("حاسبه") || ql.contains("calculator")) return "com.android.calculator2";
        if (ql.contains("ساعه") || ql.contains("ساعة") || ql.contains("منبه") || ql.contains("clock")) return "com.android.deskclock";
        return null;
    }

    private String networkLabel() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return "غير معروفة";
            NetworkCapabilities nc = cm.getNetworkCapabilities(cm.getActiveNetwork());
            if (nc == null) return "غير متصل";
            if (nc.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) return "Wi‑Fi";
            if (nc.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) return "إيثرنت";
            if (nc.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)) {
                try {
                    TelephonyManager tm = (TelephonyManager) getSystemService(Context.TELEPHONY_SERVICE);
                    if (tm != null) {
                        int type = tm.getDataNetworkType();
                        String label = cellularLabel(type);
                        if (label != null) return label;
                    }
                } catch (Exception ignored) {
                }
                return "بيانات الهاتف";
            }
            return "متصل";
        } catch (Exception e) {
            return "غير معروفة";
        }
    }

    private static String cellularLabel(int type) {
        switch (type) {
            case TelephonyManager.NETWORK_TYPE_NR:
                return "بيانات 5G";
            case TelephonyManager.NETWORK_TYPE_LTE:
                return "بيانات 4G";
            case TelephonyManager.NETWORK_TYPE_HSPAP:
            case TelephonyManager.NETWORK_TYPE_HSPA:
            case TelephonyManager.NETWORK_TYPE_HSDPA:
            case TelephonyManager.NETWORK_TYPE_UMTS:
                return "بيانات 3G";
            case TelephonyManager.NETWORK_TYPE_EDGE:
            case TelephonyManager.NETWORK_TYPE_GPRS:
                return "بيانات 2G";
            default:
                return null;
        }
    }

    private String storageLabel() {
        try {
            StatFs data = new StatFs(getFilesDir().getAbsolutePath());
            long free = data.getAvailableBytes();
            StatFs root = new StatFs("/data");
            long total = root.getTotalBytes();
            long gbFree = Math.round(free / 1073741824.0);
            long gbTotal = Math.round(total / 1073741824.0);
            if (gbTotal > 0) return gbFree + " غيغابايت متاحة من " + gbTotal;
            return gbFree + " غيغابايت متاحة";
        } catch (Exception e) {
            return "غير متاح";
        }
    }
}
