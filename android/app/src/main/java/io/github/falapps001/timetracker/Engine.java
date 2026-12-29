package io.github.falapps001.timetracker;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.util.AtomicFile;
import android.util.Log;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.time.ZoneId;
import org.json.JSONException;
import org.json.JSONObject;

/** Salinan data kecil milik Android, dan satu pintu untuk memperbarui widget, notifikasi, dan alarm. */
final class Engine {

    static final String TAG = "TimeTracker";
    /** dipanggil saat data berubah selagi aplikasi terbuka */
    static volatile Runnable onChange;

    interface Edit {
        void run(JSONObject s) throws JSONException;
    }

    private static AtomicFile file(Context c) {
        return new AtomicFile(new File(c.getFilesDir(), "state.json"));
    }

    static synchronized JSONObject load(Context c) {
        try {
            return new JSONObject(new String(file(c).readFully(), StandardCharsets.UTF_8));
        } catch (FileNotFoundException e) {
            return new JSONObject();
        } catch (Exception e) {
            Log.w(TAG, "state.json tidak terbaca, dimulai dari kosong", e);
            return new JSONObject();
        }
    }

    /** baca, ubah, simpan; tidak pernah dua sekaligus */
    static synchronized JSONObject edit(Context c, Edit f) {
        JSONObject s = load(c);
        AtomicFile a = file(c);
        FileOutputStream o = null;
        try {
            f.run(s);
            o = a.startWrite();
            o.write(s.toString().getBytes(StandardCharsets.UTF_8));
            a.finishWrite(o);
        } catch (Exception e) {
            if (o != null) a.failWrite(o);
            Log.e(TAG, "gagal menyimpan", e);
        }
        return s;
    }

    static Core core(JSONObject s) {
        return new Core(s, System.currentTimeMillis(), ZoneId.systemDefault());
    }

    static void refresh(Context c) {
        JSONObject s = edit(c, x -> {
            for (Core.Note n : core(x).due()) Notes.show(c, n);
        });
        Core k = core(s);
        Widgets.update(c, k, false);
        AlarmManager am = c.getSystemService(AlarmManager.class);
        long next = k.next();
        PendingIntent wake = tick(c, "WAKE");
        if (next == 0) am.cancel(wake);
        else if (am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, wake);
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, wake);
        // angka di widget: tiap menit selama timer jalan, tiap jam bila tidak. RTC tanpa WAKEUP: menunggu layar menyala, jadi hemat baterai
        long step = k.run() == null ? Core.HOUR : Core.MIN;
        am.set(AlarmManager.RTC, k.now / step * step + step, tick(c, "TICK"));
    }

    static void tap(Context c, String id) {
        JSONObject s = edit(c, x -> core(x).tap(id));
        clearSession(c, s);
        refresh(c);
        SyncJob.now(c);
        Runnable r = onChange;
        if (r != null) r.run();
    }

    // timer berhenti atau berganti: peringatan sesi lama tidak berlaku lagi
    private static void clearSession(Context c, JSONObject s) {
        Core k = core(s);
        Core.Entry r = k.run();
        for (Core.Act a : k.acts) if (r == null || !r.a.equals(a.id)) Notes.cancel(c, "s" + a.id);
    }

    static PendingIntent tick(Context c, String action) {
        return PendingIntent.getBroadcast(c, 0, new Intent(c, Receiver.class).setAction(action), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static Intent open(Context c, String view, long at) {
        return new Intent(c, MainActivity.class).setAction("open." + view).putExtra("view", view).putExtra("at", at)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    }
}
