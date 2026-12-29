package io.github.falapps001.timetracker;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.job.JobScheduler;
import android.content.Context;
import android.content.Intent;
import android.os.Looper;
import android.service.notification.StatusBarNotification;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.Shadows;
import org.robolectric.shadows.ShadowAlarmManager;

/** Jalur lengkap: ketukan widget, alarm, notifikasi, dan kerja latar belakang. */
@RunWith(RobolectricTestRunner.class)
public class EngineTest {

    private final Context c = RuntimeEnvironment.getApplication();
    private final long now = System.currentTimeMillis();

    @Before
    public void data() {
        ShadowAlarmManager.setCanScheduleExactAlarms(true);
        Engine.edit(c, s -> s.put("acts", new JSONArray().put(Core.obj("id", "a", "name", "Baca", "icon", "📖", "color", "#112233", "sess", 25, "goals", new JSONObject())))
            .put("entries", new JSONArray()).put("nt", Core.obj("minOn", false, "sumOn", false)));
    }

    private void send(String action) throws Exception {
        c.sendBroadcast(new Intent(action).setClass(c, Receiver.class).putExtra("id", "a"));
        Shadows.shadowOf(Looper.getMainLooper()).idle();
        Shadows.shadowOf(Receiver.worker().getLooper()).idle();
    }

    @Test
    public void ketukanMemulaiDanMenjadwalkan() throws Exception {
        send("TAP");
        Core.Entry r = Engine.core(Engine.load(c)).run();
        assertNotNull(r);
        ShadowAlarmManager am = Shadows.shadowOf(c.getSystemService(AlarmManager.class));
        boolean exact = false;
        for (ShadowAlarmManager.ScheduledAlarm x : am.getScheduledAlarms()) if (x.getType() == AlarmManager.RTC_WAKEUP) exact = x.getTriggerAtMs() == r.s + 25 * Core.MIN;
        assertTrue("alarm tepat saat sesi habis", exact);
        assertNotNull(c.getSystemService(JobScheduler.class).getPendingJob(2));
        send("TAP");
        assertNull(Engine.core(Engine.load(c)).run());
    }

    @Test
    public void sesiHabis() throws Exception {
        Engine.edit(c, s -> s.getJSONArray("entries").put(Core.obj("id", "x", "a", "a", "s", now - 26 * Core.MIN, "e", JSONObject.NULL, "l", 25, "n", "", "w", "", "u", 1)));
        send("WAKE");
        send("WAKE");
        StatusBarNotification[] n = c.getSystemService(NotificationManager.class).getActiveNotifications();
        assertEquals(1, n.length);
        assertEquals("Baca: session over", n[0].getNotification().extras.getString(Notification.EXTRA_TITLE));
        assertEquals("sess", n[0].getNotification().getChannelId());
        send("TAP"); // timer dihentikan: peringatannya ikut hilang
        assertEquals(0, c.getSystemService(NotificationManager.class).getActiveNotifications().length);
    }

    @Test
    public void setelahHpDinyalakan() throws Exception {
        send(Intent.ACTION_BOOT_COMPLETED);
        assertNotNull(c.getSystemService(JobScheduler.class).getPendingJob(1));
    }
}
