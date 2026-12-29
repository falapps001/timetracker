package io.github.falapps001.timetracker;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import android.appwidget.AppWidgetHostView;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.os.Build;
import android.os.Looper;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.GridView;
import android.widget.RemoteViews;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.time.ZoneId;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.Shadows;
import org.robolectric.annotation.GraphicsMode;

/** Menggambar widget dan notifikasi dengan data contoh. Gambarnya ada di android/app/build/renders. */
@RunWith(RobolectricTestRunner.class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
public class RenderTest {

    private JSONObject state;
    private long now;

    @Before
    public void data() throws Exception {
        JSONObject j = new JSONObject(new String(getClass().getResourceAsStream("/sample.json").readAllBytes(), StandardCharsets.UTF_8));
        state = j.getJSONObject("state");
        now = j.getLong("now");
    }

    private Core core(long plus) {
        return new Core(state, now + plus, ZoneId.of("Asia/Jakarta"));
    }

    @Test
    public void widget() throws Exception {
        for (String mode : new String[] { "notnight", "night" }) {
            RuntimeEnvironment.setQualifiers("w411dp-h891dp-" + mode + "-420dpi");
            Context c = RuntimeEnvironment.getApplication();
            data();
            assertEquals(4, draw(c, Widgets.activities(c, core(0), new StringBuilder()), 344, 68, mode + "-4x1").getNumColumns());
            assertEquals(2, draw(c, Widgets.activities(c, core(0), new StringBuilder()), 164, 68, mode + "-2x1").getNumColumns());
            assertEquals(2, draw(c, Widgets.goals(c, core(0), false, new StringBuilder()), 344, 68, mode + "-goals-4x1").getNumColumns());
            assertEquals(1, draw(c, Widgets.goals(c, core(0), true, new StringBuilder()), 164, 68, mode + "-goals-2x1").getNumColumns());
            state.getJSONObject("nt").put("sel", new org.json.JSONArray("[\"internet\",\"nihonggo\",\"self-development\",\"kerja\",\"tidur\",\"piano\"]"));
            core(0).tap("internet"); // batas minggu habis
            draw(c, Widgets.activities(c, core(1000), new StringBuilder()), 344, 170, mode + "-ask");
            state.remove("ask");
            core(1000).tap("nihonggo"); // sedang jalan: berhenti
            core(1000).tap("nihonggo");
            state.getJSONArray("entries").getJSONObject(state.getJSONArray("entries").length() - 1).put("l", 25);
            draw(c, Widgets.activities(c, core(300_000), new StringBuilder()), 344, 170, mode + "-run");
            draw(c, Widgets.goals(c, core(300_000), false, new StringBuilder()), 344, 130, mode + "-goals");
        }
    }

    @Test
    public void notifikasi() throws Exception {
        RuntimeEnvironment.setQualifiers("w411dp-h891dp-notnight-420dpi");
        Context c = RuntimeEnvironment.getApplication();
        for (Core.Note n : new Core.Note[] { core(0).plan(), core(0).summary() }) {
            View v = Notes.big(c, n).apply(c, new FrameLayout(c));
            float d = c.getResources().getDisplayMetrics().density;
            v.measure(View.MeasureSpec.makeMeasureSpec(Math.round(330 * d), View.MeasureSpec.EXACTLY), 0);
            v.layout(0, 0, v.getMeasuredWidth(), v.getMeasuredHeight());
            // Android memotong isi yang lebih tinggi dari sekitar 256dp, dikurangi kepala notifikasi
            assertTrue(n.title + ": " + v.getMeasuredHeight() / d + "dp", v.getMeasuredHeight() / d <= 230);
            save(v, "note-" + n.tag);
            Notes.show(c, n);
        }
    }

    private GridView draw(Context c, RemoteViews rv, int w, int h, String name) throws Exception {
        AppWidgetHostView host = new AppWidgetHostView(c);
        host.addView(rv.apply(c, host));
        Shadows.shadowOf(Looper.getMainLooper()).idle();
        float d = c.getResources().getDisplayMetrics().density;
        host.measure(View.MeasureSpec.makeMeasureSpec(Math.round(w * d), View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(Math.round(h * d), View.MeasureSpec.EXACTLY));
        host.layout(0, 0, host.getMeasuredWidth(), host.getMeasuredHeight());
        save(host, name);
        GridView g = host.findViewById(R.id.grid);
        assertTrue(name + ": kosong, adapter " + g.getAdapter(), g.getChildCount() > 0);
        if (!name.contains("goals")) assertEquals("tinggi ubin", 48, g.getChildAt(0).getHeight() / d, .5);
        return g;
    }

    private static void save(View v, String name) throws Exception {
        Bitmap b = Bitmap.createBitmap(v.getWidth(), v.getHeight(), Bitmap.Config.ARGB_8888);
        Canvas k = new Canvas(b);
        k.drawColor(name.startsWith("note") ? Color.WHITE : 0xff7799bb);
        v.draw(k);
        File dir = new File("build/renders");
        dir.mkdirs();
        try (FileOutputStream o = new FileOutputStream(new File(dir, Build.VERSION.SDK_INT + "-" + name + ".png"))) {
            b.compress(Bitmap.CompressFormat.PNG, 100, o);
        }
    }
}
