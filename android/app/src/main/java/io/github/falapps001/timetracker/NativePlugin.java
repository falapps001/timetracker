package io.github.falapps001.timetracker;

import android.Manifest;
import android.app.NotificationManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.PowerManager;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;
import org.json.JSONArray;
import org.json.JSONObject;

/** Sisi Android dari native.js. */
@CapacitorPlugin(name = "TimeNative")
public class NativePlugin extends Plugin {

    private Runnable tell;

    @Override
    public void load() {
        Engine.onChange = tell = () -> notifyListeners("changed", new JSObject());
        Notes.channels(getContext());
        SyncJob.periodic(getContext());
    }

    @Override
    protected void handleOnResume() {
        notifyListeners("resume", new JSObject());
    }

    @Override
    protected void handleOnDestroy() {
        if (Engine.onChange == tell) Engine.onChange = null;
    }

    /** ack: perubahan widget yang sudah disimpan app.js. Bila masih ada yang baru, salinan ditolak dan perubahan itu dikirim balik. */
    @PluginMethod
    public void push(PluginCall call) {
        long ack = call.getLong("ack", 0L);
        String text = call.getString("state", "");
        Context c = getContext().getApplicationContext();
        Receiver.worker().post(() -> {
            JSObject out = new JSObject();
            boolean[] used = { false };
            JSONObject now = Engine.edit(c, s -> {
                JSONArray ops = s.optJSONArray("ops"), rest = new JSONArray();
                for (int i = 0; ops != null && i < ops.length(); i++) if (ops.getJSONObject(i).getLong("k") > ack) rest.put(ops.get(i));
                s.put("ops", rest);
                if (rest.length() > 0) out.put("ops", rest);
                else if (!text.isEmpty()) {
                    JSONObject n = new JSONObject(text);
                    for (String k : new String[] { "acts", "entries", "first", "nt", "auth" }) s.put(k, n.opt(k));
                    used[0] = true;
                }
            });
            if (used[0]) {
                Engine.clearSession(c, now);
                Engine.refresh(c);
                Push.register(c);
            }
            call.resolve(out);
        });
    }

    @PluginMethod
    public void route(PluginCall call) {
        Intent in = MainActivity.route;
        MainActivity.route = null;
        JSObject o = new JSObject();
        if (in != null && in.getStringExtra("view") != null) {
            o.put("view", in.getStringExtra("view"));
            o.put("at", in.getLongExtra("at", 0));
        }
        call.resolve(o);
    }

    @PluginMethod
    public void saveDoc(PluginCall call) {
        execute(() -> {
            ContentResolver r = getContext().getContentResolver();
            Uri u = null;
            try {
                byte[] data = Base64.decode(call.getString("data", ""), Base64.DEFAULT);
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, call.getString("name"));
                v.put(MediaStore.MediaColumns.MIME_TYPE, call.getString("mime"));
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOCUMENTS + "/Time Tracker");
                u = r.insert(MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), v);
                if (u == null) throw new IOException("folder tidak bisa dibuka");
                try (OutputStream o = r.openOutputStream(u)) {
                    o.write(data);
                }
                call.resolve();
            } catch (Exception e) {
                if (u != null) r.delete(u, null, null); // jangan tinggalkan berkas separuh
                call.reject("Could not save the file", e);
            }
        });
    }

    @PluginMethod
    public void status(PluginCall call) {
        Context c = getContext();
        JSObject o = new JSObject();
        o.put("notif", c.getSystemService(NotificationManager.class).areNotificationsEnabled());
        o.put("battery", c.getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(c.getPackageName()));
        o.put("model", (Build.MANUFACTURER + " " + Build.MODEL).trim());
        call.resolve(o);
    }

    @PluginMethod
    public void fix(PluginCall call) {
        Context c = getContext();
        Uri pkg = Uri.parse("package:" + c.getPackageName());
        if ("battery".equals(call.getString("what"))) {
            getActivity().startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, pkg));
        } else {
            boolean asked = c.getSharedPreferences("ui", 0).getBoolean("asked", false);
            c.getSharedPreferences("ui", 0).edit().putBoolean("asked", true).apply();
            // setelah ditolak, Android tidak menampilkan pertanyaannya lagi: buka halaman pengaturannya
            if (Build.VERSION.SDK_INT >= 33 && !asked) getActivity().requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, 1);
            else getActivity().startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, c.getPackageName()));
        }
        call.resolve();
    }
}
