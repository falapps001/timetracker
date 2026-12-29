package io.github.falapps001.timetracker;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.view.View;
import android.widget.RemoteViews;

final class Notes {

    private static final String[][] CHANNELS = {
        { "sess", "Session alerts" }, { "limit", "Limit warnings" }, { "plan", "Today's plan" }, { "sum", "Weekly summary" }
    };

    static void channels(Context c) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        for (String[] x : CHANNELS) {
            boolean loud = x[0].equals("sess") || x[0].equals("limit");
            NotificationChannel ch = new NotificationChannel(x[0], x[1], loud ? NotificationManager.IMPORTANCE_HIGH : NotificationManager.IMPORTANCE_DEFAULT);
            ch.enableVibration(loud);
            m.createNotificationChannel(ch);
        }
    }

    static void show(Context c, Core.Note n) {
        channels(c);
        c.getSystemService(NotificationManager.class).notify(n.tag, 1, build(c, n));
    }

    static void cancel(Context c, String tag) {
        c.getSystemService(NotificationManager.class).cancel(tag, 1);
    }

    static Notification build(Context c, Core.Note n) {
        String ch = n.tag.equals("plan") || n.tag.equals("sum") ? n.tag : n.title.endsWith("session over") ? "sess" : "limit";
        long at = "sum".equals(n.tag) ? System.currentTimeMillis() - 7 * Core.DAY : 0;
        Notification.Builder b = new Notification.Builder(c, ch).setSmallIcon(R.drawable.ic_note).setColor(c.getColor(R.color.accent))
            .setLargeIcon(emoji(c, n.icon)).setContentTitle(n.title).setContentText(n.text).setAutoCancel(true).setShowWhen(true)
            .setCategory(n.rows.isEmpty() ? Notification.CATEGORY_ALARM : Notification.CATEGORY_REMINDER)
            .setContentIntent(PendingIntent.getActivity(c, n.tag.hashCode(), Engine.open(c, n.view, at), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        if (!n.rows.isEmpty()) b.setStyle(new Notification.DecoratedCustomViewStyle()).setCustomBigContentView(big(c, n));
        return b.build();
    }

    /** satu baris per aktivitas: ikon, nama, angka rata kanan */
    static RemoteViews big(Context c, Core.Note n) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.note);
        v.setTextViewText(R.id.title, n.title);
        for (Core.Row r : n.rows) {
            RemoteViews x;
            if (r.head != null) {
                x = new RemoteViews(c.getPackageName(), R.layout.note_head);
                x.setTextViewText(R.id.name, r.head);
            } else if (r.icons != null) {
                x = new RemoteViews(c.getPackageName(), R.layout.note_icons);
                x.setViewVisibility(R.id.name, r.more ? View.VISIBLE : View.GONE);
                x.setTextViewText(R.id.icon, String.join("  ", r.icons));
            } else {
                x = new RemoteViews(c.getPackageName(), R.layout.note_row);
                x.setTextViewText(R.id.icon, r.icon);
                x.setTextViewText(R.id.name, r.name);
                x.setTextViewText(R.id.value, r.value);
                if (r.red) x.setColor(R.id.value, "setTextColor", R.color.red);
            }
            v.addView(R.id.rows, x);
        }
        return v;
    }

    private static Bitmap emoji(Context c, String s) {
        int px = Math.round(48 * c.getResources().getDisplayMetrics().density);
        Bitmap b = Bitmap.createBitmap(px, px, Bitmap.Config.ARGB_8888);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setTextSize(px * .72f);
        p.setTextAlign(Paint.Align.CENTER);
        Paint.FontMetrics m = p.getFontMetrics();
        new Canvas(b).drawText(s, px / 2f, px / 2f - (m.ascent + m.descent) / 2, p);
        return b;
    }
}
