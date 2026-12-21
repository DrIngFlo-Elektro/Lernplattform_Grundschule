package de.lernwelt.grundschule;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Zeigt die Lernwelt in einem eigenen WebView, unabhängig von Chrome.
 *
 * Geladen wird die veröffentlichte Adresse. Ihr Service Worker speichert die Lernwelt offline und holt
 * Updates, genau wie im Browser. Für inhaltliche Änderungen braucht es deshalb keine neue APK.
 * Ist beim ersten Start kein Internet da, springt die mitgelieferte Kopie (assets/web) ein. Sie läuft
 * unter derselben Adresse, damit die Lernstände in beiden Fällen im selben Speicher liegen.
 */
public class MainActivity extends Activity {
    static final String HOST = "dringflo-elektro.github.io";
    static final String PFAD = "/Lernplattform_Grundschule/";
    static final String START = "https://" + HOST + PFAD;

    private static final int DATEI_WAEHLEN = 1;
    private static final int DATEI_SPEICHERN = 2;

    private WebView web;
    private String bruecke;
    /** true: Die Adresse war nicht erreichbar, Dateien kommen aus assets/web. Gilt bis zum nächsten Start. */
    volatile boolean mitgeliefert;
    private ValueCallback<Uri[]> dateiWahl;
    private int speicherId;
    private String speicherDaten;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        try {
            bruecke = new String(lesen(getAssets().open("bruecke.js")), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.lernwelt_blau));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setUseWideViewPort(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        web.addJavascriptInterface(new Bruecke(), "LernweltAndroid");
        web.setWebViewClient(new Seite());
        web.setWebChromeClient(new Dateiwahl());
        setContentView(web, new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.loadUrl(START);
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        ((ViewGroup) web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }

    /** Zurück-Taste: im Spiel zur Spieleauswahl, sonst die App in den Hintergrund. */
    @Override
    public void onBackPressed() {
        web.evaluateJavascript(
                "(function(){var p=document.getElementById('play');if(!p||p.hidden)return false;"
                        + "document.getElementById('back').click();return true})()",
                new ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String imSpiel) {
                        if (!"true".equals(imSpiel)) moveTaskToBack(true);
                    }
                });
    }

    static boolean istLernwelt(Uri u) {
        return "https".equals(u.getScheme()) && HOST.equals(u.getHost())
                && u.getPath() != null && u.getPath().startsWith(PFAD);
    }

    private class Seite extends WebViewClient {
        /** Die App verlässt die Lernwelt nie, auch nicht über Links. */
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return !istLernwelt(r.getUrl()) && !"about".equals(r.getUrl().getScheme());
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            if (!mitgeliefert || !istLernwelt(r.getUrl())) return null;
            String datei = r.getUrl().getPath().substring(PFAD.length());
            if (datei.isEmpty() || datei.endsWith("/")) datei += "index.html";
            try {
                return new WebResourceResponse(typ(datei), "utf-8", getAssets().open("web/" + datei));
            } catch (IOException e) {
                return null;
            }
        }

        @Override
        public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (r.isForMainFrame()) mitgelieferteLaden();
        }

        @Override
        public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse a) {
            if (r.isForMainFrame()) mitgelieferteLaden();
        }

        @Override
        public void onPageFinished(WebView v, String url) {
            if (istLernwelt(Uri.parse(url))) v.evaluateJavascript(bruecke, null);
        }

        /** Android hat den Anzeigeprozess beendet (z. B. zu wenig Speicher): neu laden statt abstürzen. */
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            recreate();
            return true;
        }
    }

    private void mitgelieferteLaden() {
        if (mitgeliefert) return;
        mitgeliefert = true;
        web.post(new Runnable() {
            @Override
            public void run() {
                web.loadUrl(START);
            }
        });
    }

    static String typ(String datei) {
        if (datei.endsWith(".html")) return "text/html";
        if (datei.endsWith(".js")) return "text/javascript";
        if (datei.endsWith(".css")) return "text/css";
        if (datei.endsWith(".svg")) return "image/svg+xml";
        if (datei.endsWith(".png")) return "image/png";
        if (datei.endsWith(".woff2")) return "font/woff2";
        if (datei.endsWith(".webmanifest")) return "application/manifest+json";
        return "application/octet-stream";
    }

    /** „Sicherung einspielen“: öffnet die Dateiauswahl von Android. */
    private class Dateiwahl extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (dateiWahl != null) dateiWahl.onReceiveValue(null);
            dateiWahl = cb;
            // Alle Typen zulassen: Viele Dateiverwaltungen kennen .json nicht und würden die Sicherung ausgrauen.
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
            try {
                startActivityForResult(i, DATEI_WAEHLEN);
            } catch (ActivityNotFoundException e) {
                dateiWahl = null;
                return false;
            }
            return true;
        }
    }

    /** Aufrufe aus bruecke.js. Sie kommen nicht im UI-Thread an. */
    private class Bruecke {
        @JavascriptInterface
        public void speichern(final int id, final String name, final String daten) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    speicherId = id;
                    speicherDaten = daten;
                    Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                            .addCategory(Intent.CATEGORY_OPENABLE)
                            .setType("application/json").putExtra(Intent.EXTRA_TITLE, name);
                    try {
                        startActivityForResult(i, DATEI_SPEICHERN);
                    } catch (ActivityNotFoundException e) {
                        gespeichert(false);
                    }
                }
            });
        }

        @JavascriptInterface
        public boolean teilen(String name, String daten) {
            File ordner = SicherungProvider.ordner(MainActivity.this);
            ordner.mkdirs();
            File[] alte = ordner.listFiles();
            if (alte != null) for (File f : alte) f.delete();
            File f = new File(ordner, name.replaceAll("[^A-Za-z0-9._-]", "_"));
            try (OutputStream o = new FileOutputStream(f)) {
                o.write(daten.getBytes(StandardCharsets.UTF_8));
            } catch (IOException e) {
                return false;
            }
            Uri uri = SicherungProvider.uri(f);
            Intent i = new Intent(Intent.ACTION_SEND).setType("application/json")
                    .putExtra(Intent.EXTRA_STREAM, uri)
                    .putExtra(Intent.EXTRA_SUBJECT, "Lernwelt-Sicherung")
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            i.setClipData(ClipData.newRawUri(name, uri));
            startActivity(Intent.createChooser(i, "Sicherung teilen"));
            return true;
        }

        @JavascriptInterface
        public boolean kopieren(String text) {
            try {
                ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE))
                        .setPrimaryClip(ClipData.newPlainText("Lernwelt-Sicherung", text));
                return true;
            } catch (RuntimeException e) {
                return false; // zu groß für die Zwischenablage
            }
        }
    }

    @Override
    protected void onActivityResult(int code, int ergebnis, Intent daten) {
        Uri uri = ergebnis == RESULT_OK && daten != null ? daten.getData() : null;
        if (code == DATEI_WAEHLEN && dateiWahl != null) {
            dateiWahl.onReceiveValue(uri == null ? null : new Uri[] {uri});
            dateiWahl = null;
        } else if (code == DATEI_SPEICHERN && speicherDaten != null) {
            if (uri != null) {
                boolean ok = false;
                try (OutputStream o = getContentResolver().openOutputStream(uri, "wt")) {
                    o.write(speicherDaten.getBytes(StandardCharsets.UTF_8));
                    ok = true;
                } catch (IOException | RuntimeException e) {
                    ok = false;
                }
                gespeichert(ok);
            }
            speicherDaten = null;
        }
    }

    private void gespeichert(boolean ok) {
        web.evaluateJavascript("LernweltAndroidFertig(" + speicherId + "," + ok + ")", null);
    }

    private static byte[] lesen(InputStream in) throws IOException {
        try (InputStream i = in) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n);
            return o.toByteArray();
        }
    }
}
