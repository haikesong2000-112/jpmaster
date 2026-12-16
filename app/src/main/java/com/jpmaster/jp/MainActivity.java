package com.jpmaster.jp;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.util.Log;
import android.view.KeyEvent;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * 语言骚舒者（原「日本語マスター」）—— 原生壳（只使用 Android 系统 API，零第三方依赖）：
 *   · WebView 承载单页界面（assets/ui.html；开启 DOM Storage 供前端 localStorage 持久化）
 *   · 语音朗读：支持 7 种语言（日/西/韩/法/德/俄/意）；优先生成在线语音（下载 mp3 → 本机缓存 → MediaPlayer 播放），
 *     失败或关闭时回退系统 TTS（按 BCP-47 语言标签切换 Locale，如 ja-JP / es-ES / ko-KR / ru-RU）
 *   · {@code JpApp} JS 桥：speak / speakNet / prefetchTts / stopSpeak、同步 HTTP（get / post）、
 *     openExternal、toast、copyText、getVersion
 *   · 返回键先交给页面 {@code window.__handleBack()} 处理（关闭弹层 / 返回上一视图），未处理时退出
 */
public class MainActivity extends Activity {

    private static final String TAG = "JPMaster";
    private static final String UA_PC =
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

    private WebView web;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private float ttsRate = 0.9f;

    private MediaPlayer player;
    /** 每次点读自增；下载/播放前比对，旧请求自动作废（避免"下个词播上一个词"） */
    private final java.util.concurrent.atomic.AtomicInteger speakSeq = new java.util.concurrent.atomic.AtomicInteger(0);
    private final ExecutorService pool = Executors.newFixedThreadPool(2);

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        web = new WebView(this);
        web.setBackgroundColor(0xFF0F1115);

        setContentView(web);

        // 启用 WebView Cookie（登录态靠它保存；后续 HttpURLConnection 请求从 getCookie 里取）
        try {
            android.webkit.CookieManager cm = android.webkit.CookieManager.getInstance();
            cm.setAcceptCookie(true);
            cm.setAcceptThirdPartyCookies(web, true);
        } catch (Exception e) {
            Log.w(TAG, "cookie manager unavailable", e);
        }

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUserAgentString(UA_PC);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        }

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage cm) {
                Log.d(TAG, cm.message() + " @" + cm.lineNumber());
                return true;
            }
        });

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleUrl(url);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    return handleUrl(request.getUrl().toString());
                }
                return false;
            }
        });

        web.addJavascriptInterface(new Bridge(), "JpApp");
        web.loadUrl("file:///android_asset/ui.html");

        initTts();
    }

    private boolean handleUrl(String url) {
        if (url == null) return false;
        if (url.startsWith("file://")) return false;
        openExternalUrl(url);
        return true;
    }

    /** 用系统浏览器 / 其他 App 打开链接 */
    private void openExternalUrl(String url) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Exception e) {
            Log.w(TAG, "openExternal failed: " + url, e);
            runToast("没有可处理该链接的应用");
        }
    }

    /* ================= 系统 TTS（兜底） ================= */

    private void initTts() {
        try {
            tts = new TextToSpeech(getApplicationContext(), new TextToSpeech.OnInitListener() {
                @Override
                public void onInit(int status) {
                    if (status != TextToSpeech.SUCCESS || tts == null) {
                        Log.w(TAG, "TTS init failed");
                        return;
                    }
                    tts.setSpeechRate(ttsRate);
                    tts.setPitch(1.0f);
                    ttsReady = true;
                }
            });
        } catch (Exception e) {
            Log.w(TAG, "TTS unavailable", e);
        }
    }

    /** 短语言代码 → 系统 TTS 使用的 BCP-47 标签 */
    private static String localeTagOf(String lang) {
        String code = (lang == null) ? "" : lang.trim().toLowerCase();
        if (code.equals("ja")) return "ja-JP";
        if (code.equals("ko")) return "ko-KR";
        if (code.equals("es")) return "es-ES";
        if (code.equals("fr")) return "fr-FR";
        if (code.equals("de")) return "de-DE";
        if (code.equals("ru")) return "ru-RU";
        if (code.equals("it")) return "it-IT";
        return code.isEmpty() ? "ja-JP" : code;
    }

    /** 系统 TTS 朗读：按语言标签切换语音（缺语音包时提示改用在线语音） */
    private void systemSpeak(final String text, final String langTag) {
        if (!ttsReady || tts == null) {
            runToast("语音不可用：请在设置里换用在线语音");
            return;
        }
        final String tag = (langTag == null || langTag.isEmpty()) ? "ja-JP" : langTag;
        runOnUiThread(new Runnable() {
            @Override public void run() {
                stopPlayer();
                try {
                    if (tts == null) return;
                    int r = tts.setLanguage(Locale.forLanguageTag(tag));
                    if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
                        runToast("系统缺少该语言的语音包（" + tag + "）：请在系统设置→文字转语音中安装，或换用在线语音");
                        return;
                    }
                    tts.setSpeechRate(Math.max(0.3f, Math.min(2.0f, ttsRate)));
                    tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "jp" + System.currentTimeMillis());
                } catch (Exception e) {
                    Log.w(TAG, "systemSpeak error", e);
                }
            }
        });
    }

    /* ================= 在线语音（下载 mp3） ================= */

    /** 依次尝试几个免费 TTS 源，下载成功即缓存到 filesDir/tts 并返回文件；lang 为 ja / es / ko / fr / de / ru / it */
    private File fetchTtsFile(String text, String lang) {
        File dir = new File(getFilesDir(), "tts");
        if (!dir.exists()) dir.mkdirs();

        final String langCode = (lang == null || lang.trim().isEmpty()) ? "ja" : lang.trim().toLowerCase();

        // 清理：缓存文件超过 400 个时删掉最旧的
        File[] olds = dir.listFiles();
        if (olds != null && olds.length > 600) {
            java.util.Arrays.sort(olds, new java.util.Comparator<File>() {
                public int compare(File a, File b) { return Long.compare(a.lastModified(), b.lastModified()); }
            });
            for (int i = 0; i < olds.length - 400; i++) olds[i].delete();
        }

        String enc = enc(text);
        // 日语沿用旧缓存文件名（复用已有缓存）；其他语言按「语言|文本」区分，避免同形词串音
        File out = new File(dir, ("ja".equals(langCode) ? md5(text) : md5(langCode + "|" + text)) + ".mp3");
        if (out.exists() && out.length() > 1024) return out;

        List<String[]> sources = new ArrayList<>();
        if ("ja".equals(langCode)) {
            // 1) 有道词典发音（国内可直连，mp3）
            sources.add(new String[]{"https://dict.youdao.com/dictvoice?le=jap&audio=" + enc, UA_PC});
            // 2) 百度翻译 TTS
            sources.add(new String[]{"https://fanyi.baidu.com/gettts?lan=jap&spd=3&source=web&text=" + enc, UA_PC});
            // 3) Google Translate TTS
            sources.add(new String[]{"https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ja&q=" + enc, UA_PC});
        } else {
            // 其他语言：Google Translate TTS（两个域名），失败时由调用方回退系统 TTS
            String tl = ("es".equals(langCode) || "ko".equals(langCode) || "fr".equals(langCode)
                    || "de".equals(langCode) || "ru".equals(langCode) || "it".equals(langCode)) ? langCode : "en";
            sources.add(new String[]{"https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=" + tl + "&q=" + enc, UA_PC});
            sources.add(new String[]{"https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=" + tl + "&q=" + enc, UA_PC});
        }

        for (String[] src : sources) {
            byte[] data = httpBytes(src[0], src[1]);
            if (data != null && data.length > 1024 && isAudio(data)) {
                try {
                    FileOutputStream fo = new FileOutputStream(out);
                    fo.write(data);
                    fo.flush();
                    fo.close();
                    Log.d(TAG, "TTS 下载成功 " + data.length + "B [" + langCode + "]");
                    return out;
                } catch (Exception e) {
                    Log.w(TAG, "TTS 写缓存失败", e);
                }
            }
        }
        return null;
    }

    private boolean isAudio(byte[] d) {
        // ID3 头 / MP3 帧同步 / OggS / RIFF
        if (d.length < 4) return false;
        if (d[0] == 'I' && d[1] == 'D' && d[2] == '3') return true;
        if ((d[0] & 0xFF) == 0xFF && (d[1] & 0xE0) == 0xE0) return true;
        if (d[0] == 'O' && d[1] == 'g' && d[2] == 'g') return true;
        if (d[0] == 'R' && d[1] == 'I' && d[2] == 'F' && d[3] == 'F') return true;
        return false;
    }

    private byte[] httpBytes(String url, String ua) {
        HttpURLConnection conn = null;
        try {
            URL u = new URL(url);
            conn = (HttpURLConnection) u.openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(8000);
            conn.setReadTimeout(12000);
            conn.setInstanceFollowRedirects(true);
            conn.setRequestProperty("User-Agent", ua);
            conn.setRequestProperty("Accept", "*/*");
            int code = conn.getResponseCode();
            if (code < 200 || code >= 300) return null;
            String ct = conn.getContentType();
            if (ct != null && ct.contains("json")) return null;   // 出错时返回的是 json
            InputStream is = conn.getInputStream();
            java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = is.read(buf)) > 0) bo.write(buf, 0, n);
            is.close();
            return bo.toByteArray();
        } catch (Exception e) {
            Log.w(TAG, "httpBytes fail " + e.getMessage());
            return null;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private void playLocal(final File f, final float rate, final int seq) {
        try {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (seq != speakSeq.get()) return;      // 已被更新的朗读请求取代
                    try {
                        stopPlayer();
                        player = new MediaPlayer();
                        player.setDataSource(f.getAbsolutePath());
                        player.prepare();
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                            try {
                                player.setPlaybackParams(player.getPlaybackParams().setSpeed(
                                        Math.max(0.5f, Math.min(1.6f, rate))));
                            } catch (Exception ignored) {}
                        }
                        player.start();
                    } catch (Exception e) {
                        Log.w(TAG, "playLocal error", e);
                    }
                }
            });
        } catch (Exception e) {
            Log.w(TAG, "playLocal outer", e);
        }
    }

    private void stopPlayer() {
        if (player != null) {
            try {
                if (player.isPlaying()) player.stop();
            } catch (Exception ignored) {}
            try { player.release(); } catch (Exception ignored) {}
            player = null;
        }
    }

    private void runToast(final String msg) {
        runOnUiThread(new Runnable() {
            @Override public void run() {
                Toast.makeText(MainActivity.this, msg, Toast.LENGTH_SHORT).show();
            }
        });
    }

    private static String enc(String s) {
        try { return URLEncoder.encode(s, "UTF-8"); } catch (Exception e) { return s; }
    }

    private static String md5(String s) {
        try {
            MessageDigest md = MessageDigest.getInstance("MD5");
            byte[] d = md.digest(s.getBytes("UTF-8"));
            StringBuilder sb = new StringBuilder();
            for (byte b : d) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            return String.valueOf(s.hashCode());
        }
    }

    /* ================= 暴露给 JS 的桥 ================= */
    public class Bridge {

        /** 系统 TTS 朗读（兜底用）：lang 为 BCP-47 标签，如 ja-JP / es-ES */
        @JavascriptInterface
        public void speak(String text, String lang, double rate) {
            if (text == null || text.trim().isEmpty()) return;
            ttsRate = (float) rate;
            speakSeq.incrementAndGet();     // 作废线上的在线语音请求
            systemSpeak(text, (lang == null || lang.trim().isEmpty()) ? "ja-JP" : lang.trim());
        }

        /** 在线语音：下载 mp3 → 播放；失败自动回退系统 TTS。lang 为 ja / es / ko / fr / de / ru / it */
        @JavascriptInterface
        public void speakNet(final String text, final double rate, final String lang) {
            if (text == null || text.trim().isEmpty()) return;
            final String txt = text.trim();
            final float r = (float) rate;
            final String langCode = (lang == null || lang.trim().isEmpty()) ? "ja" : lang.trim().toLowerCase();
            final String tag = localeTagOf(langCode);
            ttsRate = r;
            // 1) 立刻作废之前所有未播放的请求 + 掐掉正在播的音频
            final int seq = speakSeq.incrementAndGet();
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    stopPlayer();
                    if (tts != null) {
                        try { tts.stop(); } catch (Exception ignored) {}
                    }
                }
            });
            // 2) 再异步下载；下载完先比对序号，过期就直接丢弃
            pool.execute(new Runnable() {
                @Override public void run() {
                    if (seq != speakSeq.get()) return;
                    File f = fetchTtsFile(txt, langCode);
                    if (seq != speakSeq.get()) return;
                    if (f != null) playLocal(f, r, seq);
                    else {
                        Log.w(TAG, "在线语音失败，回退系统 TTS [" + langCode + "]");
                        if (seq == speakSeq.get()) systemSpeak(txt, tag);
                    }
                }
            });
        }

        /** 只下载不播放：用于「预下载 / 试听缓存」 */
        @JavascriptInterface
        public void prefetchTts(final String text) {
            if (text == null || text.trim().isEmpty()) return;
            final String txt = text.trim();
            pool.execute(new Runnable() {
                @Override public void run() {
                    File f = fetchTtsFile(txt, "ja");
                    if (f == null) runToast("下载语音失败（检查网络）");
                }
            });
        }

        @JavascriptInterface
        public void stopSpeak() {
            speakSeq.incrementAndGet();
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    stopPlayer();
                    if (tts != null) {
                        try { tts.stop(); } catch (Exception ignored) {}
                    }
                }
            });
        }

        /** 同步 GET，返回 {"ok":true,"status":200,"body":"..."} */
        @JavascriptInterface
        public String get(String url, String headersJson) {
            JSONObject out = new JSONObject();
            HttpURLConnection conn = null;
            try {
                URL u = new URL(url);
                conn = (HttpURLConnection) u.openConnection();
                conn.setRequestMethod("GET");
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(30000);
                conn.setInstanceFollowRedirects(true);
                conn.setRequestProperty("User-Agent", UA_PC);
                conn.setRequestProperty("Accept", "application/json, text/plain, */*");
                // 自动附上 WebView 里已保存的 Cookie（如网页登录态），供需要登录态的接口使用
                try {
                    String ck = android.webkit.CookieManager.getInstance().getCookie(url);
                    if (ck != null && !ck.isEmpty()) conn.setRequestProperty("Cookie", ck);
                } catch (Exception ignored) {}
                if (headersJson != null && !headersJson.isEmpty()) {
                    JSONObject h = new JSONObject(headersJson);
                    Iterator<String> it = h.keys();
                    while (it.hasNext()) {
                        String k = it.next();
                        conn.setRequestProperty(k, h.optString(k));
                    }
                }
                int code = conn.getResponseCode();
                InputStream is = (code >= 200 && code < 400) ? conn.getInputStream() : conn.getErrorStream();
                StringBuilder sb = new StringBuilder();
                if (is != null) {
                    BufferedReader br = new BufferedReader(new InputStreamReader(is, "UTF-8"));
                    String line;
                    while ((line = br.readLine()) != null) sb.append(line).append('\n');
                    br.close();
                }
                out.put("ok", code >= 200 && code < 400);
                out.put("status", code);
                out.put("body", sb.toString());
            } catch (Exception e) {
                try {
                    out.put("ok", false);
                    out.put("status", 0);
                    out.put("body", String.valueOf(e.getMessage()));
                } catch (Exception ignored) {}
            } finally {
                if (conn != null) conn.disconnect();
            }
            return out.toString();
        }

        /** 同步 POST，返回 {"ok":true,"status":200,"body":"..."} */
        @JavascriptInterface
        public String post(String url, String headersJson, String body) {
            JSONObject out = new JSONObject();
            HttpURLConnection conn = null;
            try {
                URL u = new URL(url);
                conn = (HttpURLConnection) u.openConnection();
                conn.setRequestMethod("POST");
                conn.setConnectTimeout(20000);
                conn.setReadTimeout(180000);
                conn.setDoOutput(true);
                conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                conn.setRequestProperty("User-Agent", UA_PC);
                try {
                    String ck = android.webkit.CookieManager.getInstance().getCookie(url);
                    if (ck != null && !ck.isEmpty()) conn.setRequestProperty("Cookie", ck);
                } catch (Exception ignored) {}
                if (headersJson != null && !headersJson.isEmpty()) {
                    JSONObject h = new JSONObject(headersJson);
                    Iterator<String> it = h.keys();
                    while (it.hasNext()) {
                        String k = it.next();
                        conn.setRequestProperty(k, h.optString(k));
                    }
                }
                if (body != null) {
                    OutputStream os = conn.getOutputStream();
                    os.write(body.getBytes("UTF-8"));
                    os.flush();
                    os.close();
                }
                int code = conn.getResponseCode();
                InputStream is = (code >= 200 && code < 400) ? conn.getInputStream() : conn.getErrorStream();
                StringBuilder sb = new StringBuilder();
                if (is != null) {
                    BufferedReader br = new BufferedReader(new InputStreamReader(is, "UTF-8"));
                    String line;
                    while ((line = br.readLine()) != null) sb.append(line).append('\n');
                    br.close();
                }
                out.put("ok", code >= 200 && code < 400);
                out.put("status", code);
                out.put("body", sb.toString());
            } catch (Exception e) {
                try {
                    out.put("ok", false);
                    out.put("status", 0);
                    out.put("body", String.valueOf(e.getMessage()));
                } catch (Exception ignored) {}
            } finally {
                if (conn != null) conn.disconnect();
            }
            return out.toString();
        }

        /** 打开外部链接 / 自定义 Scheme（http、https 等交由系统浏览器或对应 App 处理） */
        @JavascriptInterface
        public void openExternal(final String url) {
            runOnUiThread(new Runnable() {
                @Override public void run() { openExternalUrl(url); }
            });
        }

        @JavascriptInterface
        public void toast(final String msg) {
            runToast(msg);
        }

        /** 复制文本到系统剪贴板（导出进度用，避免超长文本走 navigator.clipboard 卡住） */
        @JavascriptInterface
        public void copyText(final String text) {
            if (text == null) return;
            try {
                android.content.ClipboardManager cm =
                        (android.content.ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null) cm.setPrimaryClip(android.content.ClipData.newPlainText("jpmaster", text));
            } catch (Exception e) {
                Log.w(TAG, "copyText failed", e);
            }
        }

        @JavascriptInterface
        public String getVersion() {
            return "2.0";
        }

    }

    /* ================= 生命周期 / 返回键 ================= */

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            onBackPressed();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        web.evaluateJavascript("(window.__handleBack && window.__handleBack()) ? '1' : '0'",
                new android.webkit.ValueCallback<String>() {
                    @Override public void onReceiveValue(String value) {
                        boolean handled = value != null && (value.contains("1") || value.contains("true"));
                        if (!handled) {
                            stopPlayer();
                            if (tts != null) { try { tts.stop(); } catch (Exception ignored) {} }
                            finish();
                        }
                    }
                });
    }

    @Override
    protected void onPause() {
        super.onPause();
        stopPlayer();
        if (tts != null) { try { tts.stop(); } catch (Exception ignored) {} }
    }

    @Override
    protected void onDestroy() {
        stopPlayer();

        try { pool.shutdownNow(); } catch (Exception ignored) {}
        if (tts != null) {
            try { tts.shutdown(); } catch (Exception ignored) {}
            tts = null;
        }
        if (web != null) {
            try {
                web.loadUrl("about:blank");
                web.removeAllViews();
                web.destroy();
            } catch (Exception ignored) {}
            web = null;
        }
        super.onDestroy();
    }
}
