package io.github.falapps001.timetracker;

import android.content.Intent;
import android.os.Bundle;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    /** halaman yang diminta widget atau notifikasi; diambil sekali oleh app.js */
    static volatile Intent route;

    @Override
    public void onCreate(Bundle saved) {
        registerPlugin(NativePlugin.class);
        super.onCreate(saved);
        if (saved == null) route = getIntent();
        // Android kadang menutup mesin web saat memori penuh: muat ulang halaman, jangan sampai aplikasinya ikut tertutup paksa
        getBridge().addWebViewListener(new WebViewListener() {
            @Override
            public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail d) {
                recreate();
                return true;
            }
        });
        // Back mengikuti riwayat halaman (lihat backSync di app.js); di Timer aplikasi disembunyikan, bukan ditutup
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView w = getBridge().getWebView();
                if (w.canGoBack()) w.goBack();
                else moveTaskToBack(true);
            }
        });
    }

    @Override
    protected void onNewIntent(Intent in) {
        super.onNewIntent(in);
        route = in;
        Runnable r = Engine.onChange;
        if (r != null) r.run();
    }
}
