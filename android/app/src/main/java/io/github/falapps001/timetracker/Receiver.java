package io.github.falapps001.timetracker;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Handler;
import android.os.HandlerThread;

/** Ketukan di widget, alarm, dan HP baru menyala. */
public class Receiver extends BroadcastReceiver {

    private static Handler worker;

    static synchronized Handler worker() {
        if (worker == null) {
            HandlerThread t = new HandlerThread("tt");
            t.start();
            worker = new Handler(t.getLooper());
        }
        return worker;
    }

    @Override
    public void onReceive(Context ctx, Intent in) {
        Context c = ctx.getApplicationContext();
        PendingResult done = goAsync();
        String act = in.getAction() == null ? "" : in.getAction(), id = in.getStringExtra("id");
        worker().post(() -> {
            boolean wait = false;
            try {
                if ("TAP".equals(act) && id != null) {
                    Engine.tap(c, id);
                    wait = Engine.load(c).has("ask");
                } else Engine.refresh(c);
                if (Intent.ACTION_BOOT_COMPLETED.equals(act) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(act)) SyncJob.periodic(c);
            } catch (RuntimeException e) {
                android.util.Log.e(Engine.TAG, act, e);
            } finally {
                // pertanyaan "Tap again" hilang sendiri setelah 6 detik
                if (wait) worker().postDelayed(() -> {
                    try {
                        Engine.refresh(c);
                    } finally {
                        done.finish();
                    }
                }, 6100);
                else done.finish();
            }
        });
    }
}
