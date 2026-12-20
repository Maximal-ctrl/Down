package io.github.maximalctrl.down;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.core.content.FileProvider;

import java.io.File;
import java.io.FileOutputStream;

/**
 * Down für Android: eine schlanke Hülle um die Web-App.
 * Inhalte und Updates kommen von der Website – die App selbst muss fast nie neu installiert werden.
 */
public class MainActivity extends Activity {

    static final String HOST = "maximal-ctrl.github.io";
    static final String HOME = "https://" + HOST + "/Down/";
    private static final int PICK_FILE = 41;

    private WebView web;
    private ValueCallback<Uri[]> fileCallback;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#110F0C"));
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#110F0C"));
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);

        // Inhalte nicht unter Status- und Navigationsleiste (und nicht unter die Tastatur) legen
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime() | WindowInsets.Type.displayCutout());
                v.setPadding(i.left, i.top, i.right, i.bottom);
            } else {
                v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(), insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            }
            return insets;
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);           // localStorage = deine Trainingsdaten
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setUserAgentString(s.getUserAgentString() + " DownAndroid/1");

        web.addJavascriptInterface(new Bridge(), "DownAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (isOurs(u) && !u.getPath().endsWith(".apk")) return false;
                // Alles andere (Mail, fremde Seiten) im passenden System-App öffnen
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                try {
                    startActivityForResult(params.createIntent(), PICK_FILE);
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });

        Notify.channels(this);
        if (Notify.prefs(this).getBoolean("notify", false)) Notify.schedule(this, true);

        web.setDownloadListener((url, ua, cd, mime, len) -> {
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) { }
        });

        if (saved != null) web.restoreState(saved);
        else web.loadUrl(startUrl(getIntent()));
    }

    static boolean isOurs(Uri u) {
        return u != null && "https".equals(u.getScheme()) && HOST.equals(u.getHost())
                && u.getPath() != null && u.getPath().startsWith("/Down");
    }

    private String startUrl(Intent intent) {
        Uri u = intent == null ? null : intent.getData();
        return isOurs(u) ? u.toString() : HOME + "#/home";
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (intent != null && isOurs(intent.getData())) web.loadUrl(intent.getData().toString());
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == PICK_FILE && fileCallback != null) {
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            fileCallback = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.evaluateJavascript("window.dispatchEvent(new Event('pagehide'))", null);
    }

    private void askPermission() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            runOnUiThread(() -> requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, 7));
        }
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        super.onRequestPermissionsResult(req, perms, res);
        boolean ok = res.length > 0 && res[0] == android.content.pm.PackageManager.PERMISSION_GRANTED;
        web.evaluateJavascript("window.dispatchEvent(new CustomEvent('down:notify-perm',{detail:" + ok + "}))", null);
    }

    @Override
    protected void onResume() {
        super.onResume();
        // Zurück aus den Einstellungen: Ansicht aktualisieren
        if (web != null) web.evaluateJavascript("window.dispatchEvent(new CustomEvent('down:notify-perm',{detail:" + Notify.allowed(this) + "}))", null);
    }

    /** Funktionen, die die Web-App im Browser hat, in der Hülle aber nachgerüstet werden müssen */
    class Bridge {
        @JavascriptInterface
        public void keepAwake(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public void shareText(String title, String text) {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
            i.putExtra(Intent.EXTRA_TEXT, text);
            if (title != null && !title.isEmpty()) i.putExtra(Intent.EXTRA_SUBJECT, title);
            startActivity(Intent.createChooser(i, title));
        }

        /** Datei (Bild, Sicherung) teilen: kommt als Base64 aus dem Browser */
        @JavascriptInterface
        public boolean shareFile(String b64, String mime, String name, String title) {
            try {
                File dir = new File(getCacheDir(), "shared");
                if (!dir.exists() && !dir.mkdirs()) return false;
                String safe = name == null ? "down" : name.replaceAll("[^A-Za-z0-9._-]", "_");
                File f = new File(dir, safe);
                try (FileOutputStream o = new FileOutputStream(f)) { o.write(Base64.decode(b64, Base64.DEFAULT)); }
                Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", f);
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType(mime == null || mime.isEmpty() ? "application/octet-stream" : mime);
                i.putExtra(Intent.EXTRA_STREAM, uri);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivity(Intent.createChooser(i, title));
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void copy(String text) {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Down", text));
        }

        @JavascriptInterface
        public String paste() {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm == null || !cm.hasPrimaryClip() || cm.getPrimaryClip().getItemCount() == 0) return "";
            CharSequence t = cm.getPrimaryClip().getItemAt(0).coerceToText(MainActivity.this);
            return t == null ? "" : t.toString();
        }

        @JavascriptInterface
        public String version() { return "2.2"; }

        /** Erinnerungen an/aus. Fragt auf Android 13+ nach der Erlaubnis; Ergebnis kommt als Event 'down:notify-perm'. */
        @JavascriptInterface
        public boolean setNotify(boolean on) {
            Notify.prefs(MainActivity.this).edit().putBoolean("notify", on).apply();
            Notify.schedule(MainActivity.this, on);
            if (on) {
                askPermission();
                new Thread(() -> Notify.check(getApplicationContext())).start(); // lange Pause? Gleich erinnern
            }
            return true;
        }

        /** Dürfen wir Benachrichtigungen zeigen? (Erlaubnis + nicht in den Einstellungen abgeschaltet) */
        @JavascriptInterface
        public boolean notifyAllowed() { return Notify.allowed(MainActivity.this); }

        @JavascriptInterface
        public void requestNotify() { askPermission(); }

        /** Android-Einstellungen für Down-Benachrichtigungen öffnen */
        @JavascriptInterface
        public void openNotifySettings() {
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                    i.putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getPackageName());
                    startActivity(i);
                } catch (Exception e) {
                    startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
                }
            });
        }

        /** Gewohnheits-Erinnerungen: {date, list:[{id,name,icon,when,time,days,doneToday}]} */
        @JavascriptInterface
        public void setHabits(String json) {
            Notify.setHabits(MainActivity.this, json);
        }

        @JavascriptInterface
        public void setLastWorkout(double ms) {
            android.content.SharedPreferences p = Notify.prefs(MainActivity.this);
            long lw = (long) ms;
            if (p.getLong("lastWorkout", 0) != lw) p.edit().putLong("lastWorkout", lw).putInt("lastLevel", 0).apply();
            Notify.updateWidgets(MainActivity.this);
        }

        @JavascriptInterface
        public boolean testNotify(String title, String body) {
            if (!Notify.allowed(MainActivity.this)) { askPermission(); return false; }
            Notify.show(MainActivity.this, Notify.ID_REMIND, title, body, "#/home");
            return true;
        }

        @JavascriptInterface
        public void circuitStart(double endAt, String name, int rounds, String station) {
            if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                runOnUiThread(() -> requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, 8));
            }
            Notify.circuitStart(MainActivity.this, (long) endAt, name == null ? "Zirkel" : name, rounds, station);
        }

        @JavascriptInterface
        public void circuitStop() { Notify.circuitStop(MainActivity.this); }
    }
}
