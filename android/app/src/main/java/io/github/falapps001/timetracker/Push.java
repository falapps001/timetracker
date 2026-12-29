package io.github.falapps001.timetracker;

import android.content.Context;
import android.content.SharedPreferences;
import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

/** Kabar langsung dari perangkat lain. Aktif setelah google-services.json ditaruh di android/app/ (lihat PANDUAN.md). */
public class Push extends FirebaseMessagingService {

    static void register(Context c) {
        if (FirebaseApp.getApps(c).isEmpty()) return; // google-services.json belum ada
        FirebaseMessaging.getInstance().getToken().addOnSuccessListener(t -> save(c, t));
    }

    private static void save(Context c, String t) {
        SharedPreferences p = c.getSharedPreferences("push", 0);
        org.json.JSONObject auth = Engine.load(c).optJSONObject("auth");
        String key = auth == null ? null : auth.optString("uid") + auth.optString("device") + t;
        if (key == null || key.equals(p.getString("sent", ""))) return;
        new Thread(() -> {
            if (Sync.register(c, t)) p.edit().putString("sent", key).apply();
        }).start();
    }

    @Override
    public void onNewToken(String t) {
        save(getApplicationContext(), t);
    }

    @Override
    public void onMessageReceived(RemoteMessage m) {
        if (!Sync.run(this)) SyncJob.now(this);
    }
}
