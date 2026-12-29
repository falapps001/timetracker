package io.github.falapps001.timetracker;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/** Dua widget: ubin untuk memulai aktivitas, dan perkembangan target mingguan. */
final class Widgets {

    public static class Activities extends AppWidgetProvider {

        @Override
        public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
            draw(c);
        }
    }

    public static class Goals extends AppWidgetProvider {

        @Override
        public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
            draw(c);
        }

        @Override
        public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle size) {
            draw(c);
        }
    }

    /** di bawah ini isinya satu kolom: yang terpenting didahulukan */
    private static final int NARROW = 288;

    private static void draw(Context c) {
        update(c, Engine.core(Engine.load(c)), true);
        SyncJob.periodic(c);
    }

    private static final String[] last = new String[2];

    /** force = false: lewati bila isinya sama, supaya posisi geser di widget tidak terganggu */
    static synchronized void update(Context c, Core k, boolean force) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] a = m.getAppWidgetIds(new ComponentName(c, Activities.class)), g = m.getAppWidgetIds(new ComponentName(c, Goals.class));
        if (a.length > 0) {
            StringBuilder sig = new StringBuilder();
            RemoteViews v = activities(c, k, sig);
            if (force || !sig.toString().equals(last[0])) m.updateAppWidget(a, v);
            last[0] = sig.toString();
        }
        if (g.length > 0) {
            StringBuilder sig = new StringBuilder();
            RemoteViews wide = goals(c, k, false, sig), narrow = goals(c, k, true, sig);
            for (int id : g) {
                int w = m.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, NARROW);
                if (force || !sig.toString().equals(last[1])) m.updateAppWidget(id, w < NARROW ? narrow : wide);
            }
            last[1] = sig.toString();
        }
    }

    static RemoteViews activities(Context c, Core k, StringBuilder sig) {
        List<Core.Tile> tiles = k.tiles();
        List<RemoteViews> items = new ArrayList<>();
        for (Core.Tile t : tiles) {
            items.add(tile(c, k, t));
            sig.append(t.a.id).append(t.a.name).append(t.a.icon).append(t.a.color).append(t.label).append(t.badge).append(t.k).append(t.on).append(t.pct).append(t.since).append(t.until).append('|');
        }
        PendingIntent tap = PendingIntent.getBroadcast(c, 1, new Intent(c, Receiver.class).setAction("TAP"), PendingIntent.FLAG_MUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        return grid(c, R.layout.widget_activities, items, tiles.stream().map(t -> t.a.id).toArray(String[]::new), tap, "No activities yet. Open Time Tracker");
    }

    static RemoteViews goals(Context c, Core k, boolean narrow, StringBuilder sig) {
        List<Core.Share> l = k.shares();
        if (narrow) l.sort(Comparator.comparingInt(s -> s.order));
        List<RemoteViews> items = new ArrayList<>();
        for (Core.Share s : l) {
            items.add(goal(c, k, s));
            sig.append(s.a.id).append(s.a.icon).append(s.text).append(s.k).append(s.i.t).append(s.i.hi).append(s.i.lo).append('|');
        }
        PendingIntent open = PendingIntent.getActivity(c, 2, Engine.open(c, "report", 0), PendingIntent.FLAG_MUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        return grid(c, R.layout.widget_goals, items, l.stream().map(s -> s.a.id).toArray(String[]::new), open, "No weekly goals yet. Hold an activity in the app to set one");
    }

    private static RemoteViews grid(Context c, int layout, List<RemoteViews> items, String[] ids, PendingIntent click, String empty) {
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        RemoteViews.RemoteCollectionItems.Builder b = new RemoteViews.RemoteCollectionItems.Builder().setHasStableIds(true).setViewTypeCount(1);
        for (int i = 0; i < ids.length; i++) b.addItem(ids[i].hashCode(), items.get(i));
        v.setRemoteAdapter(R.id.grid, b.build());
        v.setPendingIntentTemplate(R.id.grid, click);
        v.setEmptyView(R.id.grid, R.id.empty);
        v.setTextViewText(R.id.empty, empty);
        v.setOnClickPendingIntent(R.id.empty, PendingIntent.getActivity(c, 3, Engine.open(c, "timer", 0), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        return v;
    }

    private static RemoteViews tile(Context c, Core k, Core.Tile t) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.tile);
        v.setInt(R.id.bg, "setColorFilter", t.on ? solid(t.a.color) : t.a.color);
        v.setInt(R.id.bg, "setImageAlpha", t.on ? 255 : t.ask ? 0 : 51);
        boolean over = "over".equals(t.k) || t.ask;
        v.setViewVisibility(R.id.ring, over || t.sug ? View.VISIBLE : View.GONE);
        if (over) v.setInt(R.id.ring, "setColorFilter", 0xffe5484d);
        else v.setColor(R.id.ring, "setColorFilter", R.color.fg);
        v.setTextViewText(R.id.icon, t.a.icon);
        v.setTextViewText(R.id.badge, t.badge);
        v.setViewVisibility(R.id.badge, t.badge.isEmpty() ? View.GONE : View.VISIBLE);

        boolean count = t.until > k.now;
        v.setViewVisibility(R.id.time, t.on ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.name, count ? View.GONE : View.VISIBLE);
        v.setViewVisibility(R.id.left, count ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.name, t.label);
        long real = SystemClock.elapsedRealtime();
        if (t.on) v.setChronometer(R.id.time, real - (k.now - t.since), null, true);
        if (count) {
            v.setChronometerCountDown(R.id.left, true);
            v.setString(R.id.left, "setFormat", "%s left"); // sebelum setBase, supaya langsung terlihat
            v.setChronometer(R.id.left, real + (t.until - k.now), "%s left", true);
        }
        for (int id : new int[] { R.id.name, R.id.badge }) {
            if (t.on) v.setTextColor(id, Color.WHITE);
            else v.setColor(id, "setTextColor", t.ask ? R.color.red : R.color.fg);
        }

        boolean bar = t.pct >= 0 && !over;
        v.setViewVisibility(R.id.bar, bar ? View.VISIBLE : View.GONE);
        if (bar) {
            v.setProgressBar(R.id.bar, 100, t.pct, false);
            if (t.on || !t.k.isEmpty()) v.setColorStateList(R.id.bar, "setProgressTintList", ColorStateList.valueOf(t.on ? Color.WHITE : color(t.k)));
            else v.setColorStateList(R.id.bar, "setProgressTintList", R.color.bar);
            v.setColorStateList(R.id.bar, "setProgressBackgroundTintList", ColorStateList.valueOf(t.on ? 0x4dffffff : 0x47000000 | (t.a.color & 0xffffff)));
        }
        String goal = t.ask ? ": limit reached, tap again to start" : t.on ? ": running, tap to stop" : over ? ": over the weekly limit" : "";
        v.setContentDescription(R.id.tile, t.a.name + goal);
        v.setOnClickFillInIntent(R.id.tile, new Intent().putExtra("id", t.a.id));
        return v;
    }

    private static RemoteViews goal(Context c, Core k, Core.Share s) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.goal);
        // sisa jatah ditampilkan untuk minimum selama belum tercapai, lalu untuk maksimum
        long target = s.i.t < s.i.lo || s.i.hi == 0 ? s.i.lo : s.i.hi;
        v.setTextViewText(R.id.icon, s.a.icon);
        v.setTextViewText(R.id.used, Core.dur(s.i.t));
        v.setTextViewText(R.id.target, "/" + Core.num(target / (double) Core.HOUR) + "h");
        v.setTextViewText(R.id.state, s.text);
        v.setColor(R.id.state, "setTextColor", "over".equals(s.k) ? R.color.red : "warn".equals(s.k) ? R.color.soon : "ok".equals(s.k) ? R.color.ok : R.color.muted);
        v.setProgressBar(R.id.bar, 100, (int) Math.min(100, s.i.t * 100 / Math.max(1, target)), false);
        if (s.k.isEmpty()) v.setColorStateList(R.id.bar, "setProgressTintList", R.color.muted);
        else v.setColorStateList(R.id.bar, "setProgressTintList", ColorStateList.valueOf(color(s.k)));
        v.setContentDescription(R.id.goal, s.a.name + ": " + Core.dur(s.i.t) + " of " + Core.num(target / (double) Core.HOUR) + " hours, " + s.text);
        v.setOnClickFillInIntent(R.id.goal, new Intent());
        return v;
    }

    private static int color(String k) {
        return "over".equals(k) ? 0xffe5484d : "warn".equals(k) ? 0xffe8890c : 0xff1f8a5e;
    }

    /** digelapkan seperlunya supaya teks putih terbaca, sama dengan solid() di app.js */
    static int solid(int c) {
        double f = 1;
        while (1.05 / (lum(c, f) + .05) < 4.6) f -= .02;
        return Color.rgb((int) Math.round(Color.red(c) * f), (int) Math.round(Color.green(c) * f), (int) Math.round(Color.blue(c) * f));
    }

    private static double lum(int c, double f) {
        return .2126 * lin(Color.red(c) * f) + .7152 * lin(Color.green(c) * f) + .0722 * lin(Color.blue(c) * f);
    }

    private static double lin(double x) {
        x /= 255;
        return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4);
    }
}
