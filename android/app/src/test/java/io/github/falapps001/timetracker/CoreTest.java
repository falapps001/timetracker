package io.github.falapps001.timetracker;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.stream.Collectors;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;

public class CoreTest {

    static final ZoneId Z = ZoneId.of("Asia/Jakarta");

    static long t(String s) {
        return LocalDateTime.parse(s).atZone(Z).toInstant().toEpochMilli();
    }

    static JSONObject act(String id, String goals, long sess) throws Exception {
        return new JSONObject().put("id", id).put("name", id.toUpperCase()).put("icon", id).put("color", "#336699").put("sess", sess)
            .put("goals", goals == null ? new JSONObject() : new JSONObject("{\"2026-12-07\":" + goals + "}"));
    }

    static JSONObject entry(String id, String a, String s, String e) throws Exception {
        return new JSONObject().put("id", id).put("a", a).put("s", t(s)).put("e", e == null ? JSONObject.NULL : (Object) t(e)).put("n", "").put("w", "").put("l", 0).put("u", 1);
    }

    static JSONObject state(JSONObject[] acts, JSONObject... entries) throws Exception {
        return new JSONObject().put("acts", new JSONArray(acts)).put("entries", new JSONArray(entries)).put("nt", new JSONObject());
    }

    static JSONObject[] acts(JSONObject... a) {
        return a;
    }

    static Core at(JSONObject s, String when) {
        return new Core(s, t(when), Z);
    }

    static String notes(JSONObject s, String when) throws Exception {
        return at(s, when).due().stream().map(n -> n.title + " | " + n.text).collect(Collectors.joining("\n"));
    }

    /** jawaban app.js (tests/cases.mjs) harus sama persis */
    @Test
    public void samaDenganWeb() throws Exception {
        JSONArray cases = new JSONArray(new String(getClass().getResourceAsStream("/cases.json").readAllBytes(), StandardCharsets.UTF_8));
        for (int n = 0; n < cases.length(); n++) {
            JSONObject c = cases.getJSONObject(n);
            Core k = new Core(c.getJSONObject("state"), c.getLong("now"), Z);
            for (int i = 0; i < k.acts.size(); i++) {
                same(n + " minggu ini " + i, c.getJSONArray("cur"), i, k.info(k.acts.get(i), k.monday(k.now)));
                same(n + " minggu lalu " + i, c.getJSONArray("prev"), i, k.info(k.acts.get(i), k.monday(k.now).minusDays(7)));
            }
            String max = "", min = "";
            for (Core.Share s : k.shares()) {
                if (s.todo) min += " " + s.a.icon + " " + Core.dur(s.left);
                else if (s.i.hi > 0 && s.i.t >= s.i.lo) max += " " + s.a.icon + " " + Core.dur(s.left);
            }
            assertEquals("kasus " + n, c.getString("today"), ((max.isEmpty() ? "" : "Left today" + max) + (min.isEmpty() ? "" : " To do today" + min)).trim());
        }
    }

    private static void same(String msg, JSONArray want, int i, Core.Info got) throws Exception {
        if (want.isNull(i)) {
            assertNull(msg, got);
            return;
        }
        JSONObject w = want.getJSONObject(i);
        assertEquals(msg, w.getString("text"), got.text);
        assertEquals(msg, w.getLong("t"), got.t);
        assertEquals(msg, w.getString("cls"), got.cls);
        assertEquals(msg, w.getBoolean("over"), got.over);
        assertEquals(msg, w.getBoolean("warn"), got.warn);
        assertEquals(msg, w.getDouble("behind"), got.behind, 1);
    }

    @Test
    public void ketukan() throws Exception {
        JSONObject s = state(acts(act("a", null, 25), act("b", null, 0)), entry("x", "b", "2026-12-30T09:00", null));
        at(s, "2026-12-30T10:00").tap("a"); // ganti
        Core k = at(s, "2026-12-30T10:00:30");
        assertEquals("a", k.run().a);
        assertEquals(25, k.run().l);
        assertEquals(2, k.entries.size());
        assertEquals(t("2026-12-30T10:00"), k.entries.get(0).e);
        k.tap("a"); // berhenti sebelum 1 menit: dibuang
        k = at(s, "2026-12-30T10:01");
        assertNull(k.run());
        assertEquals(1, k.entries.size());
        JSONArray ops = s.getJSONArray("ops");
        assertEquals(3, ops.length());
        assertTrue(ops.getJSONObject(2).isNull("rec"));
        assertEquals("2026-12-30", ops.getJSONObject(2).getString("day"));
        assertEquals(3, ops.getJSONObject(2).getLong("k"));
    }

    @Test
    public void batasHabisBertanyaDulu() throws Exception {
        JSONObject s = state(acts(act("a", "{\"min\":0,\"max\":2}", 0), act("b", "{\"min\":10,\"max\":0}", 0)), entry("x", "a", "2026-12-28T09:00", "2026-12-28T11:30"));
        at(s, "2026-12-30T10:00").tap("a");
        Core k = at(s, "2026-12-30T10:00:03");
        assertNull(k.run());
        List<Core.Tile> l = k.tiles();
        assertEquals("Tap again", l.get(0).label);
        assertEquals("Limit", l.get(0).badge);
        assertEquals("Instead", l.get(1).badge);
        k.tap("a");
        assertEquals("other", at(s, "2026-12-30T10:00:04").run().w);

        s = state(acts(act("a", "{\"min\":0,\"max\":2}", 0)), entry("x", "a", "2026-12-28T09:00", "2026-12-28T11:30"));
        at(s, "2026-12-30T10:00").tap("a");
        at(s, "2026-12-30T10:00:07").tap("a"); // lewat 6 detik: bertanya lagi
        assertNull(at(s, "2026-12-30T10:00:08").run());
    }

    @Test
    public void peringatanSekaliSaja() throws Exception {
        JSONObject s = state(acts(act("a", "{\"min\":0,\"max\":2}", 30)), entry("x", "a", "2026-12-28T09:00", "2026-12-28T10:00"), entry("y", "a", "2026-12-30T13:00", null));
        s.getJSONArray("entries").getJSONObject(1).put("l", 30);
        s.getJSONObject("nt").put("minOn", false).put("sumOn", false);
        assertEquals("A: runs out Fri | 1:00 left · keep to 0:13/day", notes(s, "2026-12-30T13:00"));
        assertEquals("", notes(s, "2026-12-30T13:10"));
        assertEquals(t("2026-12-30T13:30"), at(s, "2026-12-30T13:10").next());
        assertEquals("A: session over | 0:30 done · timer still running", notes(s, "2026-12-30T13:30"));
        assertEquals("", notes(s, "2026-12-30T13:31"));
        assertEquals(t("2026-12-30T13:45"), at(s, "2026-12-30T13:31").next());
        assertEquals("A: 15 min left | 1:45 of 2h this week", notes(s, "2026-12-30T13:45"));
        assertEquals(t("2026-12-30T14:00"), at(s, "2026-12-30T13:45").next());
        assertEquals("A: limit reached | 2:00 of 2h this week", notes(s, "2026-12-30T14:00"));
        assertEquals("", notes(s, "2026-12-30T14:30"));
        assertEquals(0, at(s, "2026-12-30T14:30").next());
    }

    @Test
    public void rencanaDanRingkasan() throws Exception {
        JSONObject s = state(acts(act("a", "{\"min\":7,\"max\":0}", 0), act("b", "{\"min\":0,\"max\":2}", 0), act("c", "{\"min\":1,\"max\":0}", 0)),
            entry("p", "a", "2026-12-15T09:00", "2026-12-15T17:00"), entry("q", "a", "2026-12-22T09:00", "2026-12-22T14:00"),
            entry("r", "b", "2026-12-23T09:00", "2026-12-23T12:00"), entry("s", "c", "2026-12-24T09:00", "2026-12-24T11:00"));
        assertEquals(t("2026-12-28T06:30"), at(s, "2026-12-28T06:00").next());
        List<Core.Note> n = at(s, "2026-12-28T08:00").due();
        assertEquals(2, n.size());
        assertEquals("Today's plan", n.get(0).title);
        assertEquals("[To do, A 1:00, C 0:09, Limits, B max 0:17]", rows(n.get(0)));
        assertEquals("Last week: 1 of 3 goals reached", n.get(1).title);
        assertEquals("[Reached, [c], Missed, A 2:00 short, B 1:00 over, Biggest change, A ↓ 3:00]", rows(n.get(1)));
        assertEquals("", notes(s, "2026-12-28T09:00"));
        assertEquals("tidak dikirim terlambat", 0, at(s, "2026-12-29T11:00").due().size());
        s.getJSONObject("nt").put("days", new JSONArray("[0,4]")); // Senin dan Jumat
        assertEquals(0, at(s, "2026-12-30T07:00").due().size());
        assertEquals(t("2027-01-01T06:30"), at(s, "2026-12-30T07:00").next());
        // minimum belum tercapai tetapi maksimum terancam: jatahnya tetap berupa angka
        JSONObject m = state(acts(act("a", "{\"min\":4,\"max\":5}", 0)), entry("o", "a", "2026-12-25T06:00", "2026-12-25T10:00"), entry("p", "a", "2026-12-28T06:00", "2026-12-28T09:30"));
        assertTrue(rows(at(m, "2026-12-28T10:00").plan()).endsWith("Limits, A max 0:00]"));
        assertNull("semua aman: tidak ada notifikasi", at(state(acts(act("a", null, 0))), "2026-12-30T07:00").plan());
    }

    private static String rows(Core.Note n) {
        return n.rows.stream().map(r -> r.head != null ? r.head : r.icons != null ? r.icons.toString() : r.name + " " + r.value).collect(Collectors.toList()).toString();
    }

    @Test
    public void ubin() throws Exception {
        JSONObject[] a = new JSONObject[10];
        for (int i = 0; i < 10; i++) a[i] = act("k" + i, null, 0);
        JSONObject s = state(a, entry("x", "k9", "2026-12-30T09:00", null));
        assertEquals("k9", at(s, "2026-12-30T10:00").tiles().get(0).a.id);
        s.getJSONArray("entries").getJSONObject(0).put("a", "k5");
        assertEquals("k0", at(s, "2026-12-30T10:00").tiles().get(0).a.id); // sudah terlihat: tidak pindah
        s.getJSONObject("nt").put("sel", new JSONArray("[\"k1\",\"hilang\"]"));
        assertEquals("[k5, k1]", at(s, "2026-12-30T10:00").tiles().stream().map(x -> x.a.id).collect(Collectors.toList()).toString());
        assertEquals("Self Dev.", Core.brief("Self Development", 13));
        assertFalse(at(s, "2026-12-30T10:00").tiles().get(1).on);
    }
}
