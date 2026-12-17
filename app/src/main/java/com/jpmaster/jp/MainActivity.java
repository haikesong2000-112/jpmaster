package com.jpmaster.jp;

import android.annotation.SuppressLint;
import android.annotation.TargetApi;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.speech.tts.TextToSpeech;
import android.util.Base64;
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
import java.security.KeyStore;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * 语言骚舒者（原「日本語マスター」）—— 原生壳（只使用 Android 系统 API，零第三方依赖）：
 *   · WebView 承载单页界面（assets/ui.html；开启 DOM Storage 供前端 localStorage 持久化）
 *   · 语音朗读：支持 7 种语言（日/西/韩/法/德/俄/意）；优先生成在线语音（下载 mp3 → 本机缓存 → MediaPlayer 播放），
 *     失败或关闭时回退系统 TTS（按 BCP-47 语言标签切换 Locale，如 ja-JP / es-ES / ko-KR / ru-RU）
 *   · {@code JpApp} JS 桥：speak / speakNet / prefetchTts / stopSpeak、同步 HTTP（get / post）、
 *     openExternal、toast、copyText、secureSet / secureGet / secureRemove（Android Keystore 加密存储 API Key）、getVersion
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
    private final ExecutorService pool = Executors.newCachedThreadPool();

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

    /** 去掉重音组合符等朗读时不需要的字符（俄语重音符 U+0301 会让部分在线 TTS 合成失败或读错） */
    private static String sanitizeTtsText(String text) {
        if (text == null) return "";
        return text.replace("\u0301", "").replace("\uFEFF", "").replace("\u200B", "").trim();
    }

    /** 系统 TTS 朗读：按语言标签切换语音（缺语音包时提示改用在线语音） */
    private void systemSpeak(final String text, final String langTag) {
        if (!ttsReady || tts == null) {
            runToast("系统语音尚未就绪或不可用：请检查设置或安装系统语音包");
            return;
        }
        final String rawTag = (langTag == null || langTag.isEmpty()) ? "ja-JP" : langTag;
        final String cleanText = sanitizeTtsText(text);
        if (cleanText.isEmpty()) return;
        runOnUiThread(new Runnable() {
            @Override public void run() {
                stopPlayer();
                try {
                    if (tts == null) return;
                    int r = tts.setLanguage(Locale.forLanguageTag(rawTag));
                    if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
                        // 回退 1：只用语言代码（部分引擎只识别 "es"/"ja" 而不识别带地区的 "es-ES"）
                        String langOnly = rawTag.contains("-") ? rawTag.substring(0, rawTag.indexOf('-')) : rawTag;
                        r = tts.setLanguage(Locale.forLanguageTag(langOnly));
                    }
                    if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
                        runToast("系统缺少该语言的语音包（" + rawTag + "）：请在系统设置→文字转语音中安装，或换用在线语音");
                        return;
                    }
                    tts.setSpeechRate(Math.max(0.3f, Math.min(2.0f, ttsRate)));
                    int spoken = tts.speak(cleanText, TextToSpeech.QUEUE_FLUSH, null, "jp" + System.currentTimeMillis());
                    if (spoken != TextToSpeech.SUCCESS) {
                        runToast("系统语音朗读失败，请尝试切换为在线语音");
                    }
                } catch (Exception e) {
                    Log.w(TAG, "systemSpeak error", e);
                    runToast("系统语音朗读失败，请尝试切换为在线语音");
                }
            }
        });
    }

    /* ================= 在线语音（下载 mp3） ================= */

    /**
     * 离线字母发音：APK 内置全部字母表字符的 mp3（assets/letter_audio/<lang>/<md5(lang|text)>.mp3），
     * 点击字母时可直接本地播放（毫秒级、不依赖网络，解决字母点击延迟与个别字母不发音）。
     * 首次使用时把资源复制到 filesDir/tts/letter_*.mp3 缓存；不存在则返回 null 走在线 / 系统 TTS。
     */
    private File extractLetterAsset(String text, String langCode) {
        if (text == null || text.isEmpty() || text.length() > 4) return null;
        return extractBundledAudio(text, langCode, "letter_audio", "letter_", "extractLetterAsset");
    }

    /**
     * 离线词句发音：APK 内置常用单词与例句的 mp3（assets/offline_audio/<lang>/<md5(lang|text)>.mp3），
     * 解决部分单词与整句在线合成失败（如有道对多词短语 / 例句返回 500）导致点击无声的问题。
     * 命中时复制到 filesDir/tts/offline_*.mp3 本地播放；未命中返回 null 走在线 TTS。
     */
    private File extractOfflineAsset(String text, String langCode) {
        if (text == null || text.isEmpty() || text.length() > 400) return null;
        return extractBundledAudio(text, langCode, "offline_audio", "offline_", "extractOfflineAsset");
    }

    /** 从 assets/<folder>/<lang>/<md5(lang|text)>.mp3 复制内置音频到缓存并返回本地文件；不存在返回 null */
    private File extractBundledAudio(String text, String langCode, String folder, final String prefix, String logTag) {
        if (text == null || text.isEmpty() || langCode == null || langCode.isEmpty()) return null;
        final String key = md5(langCode + "|" + text);
        final String assetPath = folder + "/" + langCode + "/" + key + ".mp3";
        InputStream in = null;
        try {
            try { in = getAssets().open(assetPath); } catch (Exception e) { return null; }
            File dir = new File(getFilesDir(), "tts");
            if (!dir.exists()) dir.mkdirs();
            File out = new File(dir, prefix + key + ".mp3");
            if (isUsableAudioFile(out)) return out;
            File tmp = new File(dir, out.getName() + ".part" + System.nanoTime());
            try {
                FileOutputStream fo = new FileOutputStream(tmp);
                byte[] buf = new byte[4096];
                int n;
                while ((n = in.read(buf)) > 0) fo.write(buf, 0, n);
                fo.flush();
                fo.close();
                if (!tmp.renameTo(out)) {
                    out.delete();
                    if (!tmp.renameTo(out)) {
                        java.io.FileInputStream fi = new java.io.FileInputStream(tmp);
                        FileOutputStream fo2 = new FileOutputStream(out);
                        byte[] b2 = new byte[4096];
                        int m;
                        while ((m = fi.read(b2)) > 0) fo2.write(b2, 0, m);
                        fo2.flush();
                        fo2.close();
                        fi.close();
                        tmp.delete();
                    }
                }
                return isUsableAudioFile(out) ? out : null;
            } catch (Exception e) {
                Log.w(TAG, logTag + " write fail", e);
                try { tmp.delete(); } catch (Exception ignored) {}
                return null;
            }
        } catch (Exception e) {
            return null;
        } finally {
            if (in != null) { try { in.close(); } catch (Exception ignored) {} }
        }
    }

    /** 检查缓存文件是否完整可播（文件头为音频格式且体积合理） */
    private boolean isUsableAudioFile(File f) {
        if (f == null || !f.exists() || f.length() <= 1024) return false;
        try {
            byte[] head = new byte[4];
            java.io.FileInputStream in = new java.io.FileInputStream(f);
            int n = in.read(head);
            in.close();
            return n >= 4 && isAudio(head);
        } catch (Exception e) {
            return false;
        }
    }

    /**
     * 判断朗读文本是否为词组 / 句子（含空白、句读标点，或超出单个单词的常见长度）：
     * 有道词典发音对多词短语与整句大量返回 500（returned null audio），这类文本应优先走 Google TTS。
     */
    private static boolean looksLikePhrase(String text, String langCode) {
        if (text == null) return false;
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (Character.isWhitespace(c)) return true;
            if (",.!?;:\"()".indexOf(c) >= 0) return true;
            if (c == '\u3001' || c == '\u3002' || c == '\uFF0C' || c == '\uFF01' || c == '\uFF1F' || c == '\uFF1B'
                    || c == '\uFF1A' || c == '\u2026' || c == '\u300C' || c == '\u300D' || c == '\u300E' || c == '\u300F') return true;
        }
        final int n = text.codePointCount(0, text.length());
        return "ja".equals(langCode) ? n > 10 : n > 14;
    }

    /** 依次尝试多个免费 TTS 源，下载成功即原子写入 filesDir/tts 并返回文件；lang 为 ja / es / ko / fr / de / ru / it */
    private File fetchTtsFile(String text, String lang, int seq) {
        File dir = new File(getFilesDir(), "tts");
        if (!dir.exists()) dir.mkdirs();

        final String langCode = (lang == null || lang.trim().isEmpty()) ? "ja" : lang.trim().toLowerCase();
        final String cleanText = sanitizeTtsText(text);

        // 清理：缓存文件超过 600 个时删掉最旧的（含遗留的 .part 临时文件）
        File[] olds = dir.listFiles();
        if (olds != null && olds.length > 600) {
            java.util.Arrays.sort(olds, new java.util.Comparator<File>() {
                public int compare(File a, File b) { return Long.compare(a.lastModified(), b.lastModified()); }
            });
            for (int i = 0; i < olds.length - 400; i++) olds[i].delete();
        }

        String enc = enc(cleanText);
        // 日语沿用旧缓存文件名（复用已有缓存）；其他语言按「语言|文本」区分，避免同形词串音
        File out = new File(dir, ("ja".equals(langCode) ? md5(cleanText) : md5(langCode + "|" + cleanText)) + ".mp3");
        if (out.exists()) {
            if (isUsableAudioFile(out)) return out;
            out.delete();                 // 损坏 / 半截缓存：删除后重新下载，修复“有时点击没声音”
        }

        List<String[]> sources = new ArrayList<>();
        final String tl = ("es".equals(langCode) || "ko".equals(langCode) || "fr".equals(langCode)
                || "de".equals(langCode) || "ru".equals(langCode) || "it".equals(langCode)) ? langCode : "en";
        final String gtl = "ja".equals(langCode) ? "ja" : tl;
        final String youdao = "https://dict.youdao.com/dictvoice?le=" + ("ja".equals(langCode) ? "jap" : tl) + "&audio=" + enc;
        final String googleA = "https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=" + gtl + "&q=" + enc;
        final String googleB = "https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=" + gtl + "&q=" + enc;
        final String baidu = "https://fanyi.baidu.com/gettts?lan=jap&spd=3&source=web&text=" + enc;
        if (looksLikePhrase(cleanText, langCode)) {
            // 词组 / 例句：Google TTS 对多语言整句稳定返回 mp3；有道仅对较短且不含句末标点的词组兜底
            sources.add(new String[]{googleA, UA_PC});
            sources.add(new String[]{googleB, UA_PC});
            if ("ja".equals(langCode)) sources.add(new String[]{baidu, UA_PC});
            if (cleanText.length() <= 24 && !cleanText.matches(".*[.!?。！？].*")) sources.add(new String[]{youdao, UA_PC});
        } else {
            // 单个单词：优先有道词典发音（国内可直连），失败自动回退 Google TTS
            sources.add(new String[]{youdao, UA_PC});
            sources.add(new String[]{googleA, UA_PC});
            sources.add(new String[]{googleB, UA_PC});
            if ("ja".equals(langCode)) sources.add(new String[]{baidu, UA_PC});
        }

        for (String[] src : sources) {
            if (seq >= 0 && seq != speakSeq.get()) return null;      // 已被新的朗读请求取代，立即停止
            byte[] data = httpBytes(src[0], src[1], seq);
            if (seq >= 0 && seq != speakSeq.get()) return null;
            if (data != null && data.length > 1024 && isAudio(data)) {
                File tmp = new File(dir, out.getName() + ".part" + System.nanoTime());
                try {
                    FileOutputStream fo = new FileOutputStream(tmp);
                    fo.write(data);
                    fo.flush();
                    fo.close();
                    // 原子替换，避免写入中断留下损坏缓存
                    if (!tmp.renameTo(out)) {
                        // 少数文件系统 rename 覆盖失败：先删旧文件再重命名
                        out.delete();
                        if (!tmp.renameTo(out)) {
                            FileOutputStream fo2 = new FileOutputStream(out);
                            fo2.write(data);
                            fo2.flush();
                            fo2.close();
                            tmp.delete();
                        }
                    }
                    Log.d(TAG, "TTS 下载成功 " + data.length + "B [" + langCode + "]");
                    return out;
                } catch (Exception e) {
                    Log.w(TAG, "TTS 写缓存失败", e);
                    try { tmp.delete(); } catch (Exception ignored) {}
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

    private byte[] httpBytes(String url, String ua, int seq) {
        HttpURLConnection conn = null;
        try {
            if (seq >= 0 && seq != speakSeq.get()) return null;
            URL u = new URL(url);
            conn = (HttpURLConnection) u.openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(5000);
            conn.setReadTimeout(8000);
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
            while ((n = is.read(buf)) > 0) {
                if (seq >= 0 && seq != speakSeq.get()) {        // 过期请求立即断开，不阻塞新请求
                    try { is.close(); } catch (Exception ignored) {}
                    return null;
                }
                bo.write(buf, 0, n);
            }
            is.close();
            return bo.toByteArray();
        } catch (Exception e) {
            Log.w(TAG, "httpBytes fail " + e.getMessage());
            return null;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    /** 播放本地缓存 mp3；失败（文件损坏 / 解码错误）时删除缓存并回退系统 TTS，避免“点击没声音” */
    private void playLocal(final File f, final float rate, final int seq, final String text, final String tag) {
        try {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (seq != speakSeq.get()) return;      // 已被更新的朗读请求取代
                    try {
                        stopPlayer();
                        player = new MediaPlayer();
                        player.setDataSource(f.getAbsolutePath());
                        player.setOnErrorListener(new MediaPlayer.OnErrorListener() {
                            @Override public boolean onError(MediaPlayer mp, int what, int extra) {
                                Log.w(TAG, "MediaPlayer error what=" + what + " extra=" + extra);
                                try { f.delete(); } catch (Exception ignored) {}
                                if (seq == speakSeq.get()) systemSpeak(text, tag);
                                return true;
                            }
                        });
                        player.setOnCompletionListener(new MediaPlayer.OnCompletionListener() {
                            @Override public void onCompletion(MediaPlayer mp) {
                                try { mp.release(); } catch (Exception ignored) {}
                                if (player == mp) player = null;
                            }
                        });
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
                        try { f.delete(); } catch (Exception ignored) {}
                        if (seq == speakSeq.get()) systemSpeak(text, tag);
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

    /* ================= 安全存储（API Key） =================
     * Android 7.0+（API 23+）：AndroidKeyStore 生成不可导出的 AES-256 密钥，
     *   用 AES/GCM 加密后存 SharedPreferences（v1:Base64(iv):Base64(ciphertext)）；
     * Android 5.0–6.0（API 21–22）：没有 KeyGenParameterSpec，退化为私有 SharedPreferences 明文并记录日志。
     */

    private static final String SECURE_PREFS = "jpmaster_secure";
    private static final String SECURE_KEY_ALIAS = "jpmaster_secure_aes_key";

    private SharedPreferences securePrefs() {
        return getSharedPreferences(SECURE_PREFS, Context.MODE_PRIVATE);
    }

    @TargetApi(Build.VERSION_CODES.M)
    private SecretKey getOrCreateSecureKey() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (ks.containsAlias(SECURE_KEY_ALIAS)) {
            return (SecretKey) ks.getKey(SECURE_KEY_ALIAS, null);
        }
        KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        kg.init(new KeyGenParameterSpec.Builder(SECURE_KEY_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build());
        return kg.generateKey();
    }

    private boolean secureSetRaw(String name, String value) {
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
                Log.w(TAG, "Android < 6.0：安全存储退化为应用私有 SharedPreferences（未加密）");
                return securePrefs().edit().putString("plain_" + name, value).commit();
            }
            SecretKey key = getOrCreateSecureKey();
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key);
            byte[] iv = cipher.getIV();
            byte[] ct = cipher.doFinal(value.getBytes("UTF-8"));
            String stored = "v1:" + Base64.encodeToString(iv, Base64.NO_WRAP) + ":" + Base64.encodeToString(ct, Base64.NO_WRAP);
            return securePrefs().edit().putString(name, stored).remove("plain_" + name).commit();
        } catch (Exception e) {
            Log.w(TAG, "secureSet failed", e);
            return false;
        }
    }

    private String secureGetRaw(String name) {
        try {
            SharedPreferences sp = securePrefs();
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
                return sp.getString("plain_" + name, null);
            }
            String stored = sp.getString(name, null);
            if (stored == null || !stored.startsWith("v1:")) return null;
            String[] parts = stored.split(":");
            if (parts.length != 3) return null;
            SecretKey key = getOrCreateSecureKey();
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key,
                    new GCMParameterSpec(128, Base64.decode(parts[1], Base64.NO_WRAP)));
            byte[] plain = cipher.doFinal(Base64.decode(parts[2], Base64.NO_WRAP));
            return new String(plain, "UTF-8");
        } catch (Exception e) {
            Log.w(TAG, "secureGet failed", e);
            return null;
        }
    }

    private void secureRemoveRaw(String name) {
        try {
            securePrefs().edit().remove(name).remove("plain_" + name).commit();
        } catch (Exception e) {
            Log.w(TAG, "secureRemove failed", e);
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
            systemSpeak(sanitizeTtsText(text), (lang == null || lang.trim().isEmpty()) ? "ja-JP" : lang.trim());
        }

        /**
         * 字母 / 假名离线即时发音：优先播放 APK 内置音频（assets/letter_audio），
         * 毫秒级响应且不依赖网络；未内置的字符回退在线语音 → 系统 TTS。
         */
        @JavascriptInterface
        public void speakLetter(final String text, final String lang, final double rate) {
            if (text == null || text.trim().isEmpty()) return;
            final String txt = sanitizeTtsText(text);
            if (txt.isEmpty()) return;
            final float r = (float) rate;
            final String langCode = (lang == null || lang.trim().isEmpty()) ? "ja" : lang.trim().toLowerCase();
            final String tag = localeTagOf(langCode);
            ttsRate = r;
            final int seq = speakSeq.incrementAndGet();
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    stopPlayer();
                    if (tts != null) { try { tts.stop(); } catch (Exception ignored) {} }
                }
            });
            pool.execute(new Runnable() {
                @Override public void run() {
                    if (seq != speakSeq.get()) return;
                    File f = extractLetterAsset(txt, langCode);
                    if (seq != speakSeq.get()) return;
                    if (f != null) { playLocal(f, r, seq, txt, tag); return; }
                    // 兜底：内置字母资源缺失时先查内置词句音频，再走在线语音，最后回退系统 TTS
                    File g = extractOfflineAsset(txt, langCode);
                    if (seq != speakSeq.get()) return;
                    if (g == null) g = fetchTtsFile(txt, langCode, seq);
                    if (seq != speakSeq.get()) return;
                    if (g != null) playLocal(g, r, seq, txt, tag);
                    else if (seq == speakSeq.get()) systemSpeak(txt, tag);
                }
            });
        }

        /** 在线语音：下载 mp3 → 播放；失败自动回退系统 TTS。lang 为 ja / es / ko / fr / de / ru / it */
        @JavascriptInterface
        public void speakNet(final String text, final double rate, final String lang) {
            if (text == null || text.trim().isEmpty()) return;
            final String txt = sanitizeTtsText(text);
            if (txt.isEmpty()) return;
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
                    File f = extractLetterAsset(txt, langCode);      // 字母 / 假名字符直接命中内置音频，无需联网
                    if (f == null) f = extractOfflineAsset(txt, langCode);   // 内置单词 / 例句离线音频（不依赖网络）
                    if (f == null) f = fetchTtsFile(txt, langCode, seq);
                    if (seq != speakSeq.get()) return;
                    if (f != null) playLocal(f, r, seq, txt, tag);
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
            final String txt = sanitizeTtsText(text);
            final int seq = speakSeq.get();
            pool.execute(new Runnable() {
                @Override public void run() {
                    File f = fetchTtsFile(txt, "ja", seq);
                    if (f == null && seq == speakSeq.get()) runToast("下载语音失败（检查网络）");
                }
            });
        }

        /** 安全存储：把敏感值（如 AI API Key）用 Android Keystore AES-GCM 加密保存；成功返回 true */
        @JavascriptInterface
        public boolean secureSet(String name, String value) {
            if (name == null || name.isEmpty() || value == null) return false;
            return secureSetRaw(name, value);
        }

        /** 安全存储：读取；不存在或解密失败返回 null */
        @JavascriptInterface
        public String secureGet(String name) {
            if (name == null || name.isEmpty()) return null;
            return secureGetRaw(name);
        }

        /** 安全存储：删除 */
        @JavascriptInterface
        public void secureRemove(String name) {
            if (name == null || name.isEmpty()) return;
            secureRemoveRaw(name);
        }

        /** 立即停止当前朗读 / 播放 */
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
            return "2.4";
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
