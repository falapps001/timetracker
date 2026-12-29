package io.github.falapps001.timetracker;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Hitungan untuk widget dan notifikasi, tanpa bagian Android supaya bisa dites di komputer.
 * Rumusnya sama dengan goalInfo, todayLeft, dan tap di app.js; CoreTest membandingkan hasil keduanya.
 */
final class Core {

    static final long MIN = 60_000L, HOUR = 60 * MIN, DAY = 24 * HOUR;

    static final class Act {
        String id, name, icon, kind;
        int color;
        long sess;
        boolean hidden;
        JSONObject goals;
    }

    static final class Entry {
        String id, a, n, w;
        long s, e, l, u; // e = 0: masih berjalan

        JSONObject rec() {
            return obj("a", a, "s", s, "e", e == 0 ? JSONObject.NULL : (Object) e, "n", n, "l", l, "w", w);
        }
    }

    static final class Info {
        long t, lo, hi;
        boolean over, warn, isShort, last, onPace;
        String out = "", cls = "", text = "";
        double perDay;
        double behind;
    }

    final JSONObject state;
    final ZoneId zone;
    final long now;
    final List<Act> acts = new ArrayList<>();
    final List<Entry> entries = new ArrayList<>();

    Core(JSONObject state, long now, ZoneId zone) {
        this.state = state;
        this.now = now;
        this.zone = zone;
        JSONArray as = arr("acts"), es = arr("entries");
        for (int i = 0; i < as.length(); i++) {
            JSONObject o = as.optJSONObject(i);
            Act a = new Act();
            a.id = o.optString("id");
            a.name = o.optString("name");
            a.icon = o.optString("icon");
            a.kind = o.optString("kind");
            a.sess = o.optLong("sess");
            a.hidden = o.optBoolean("hidden");
            a.goals = o.optJSONObject("goals");
            try {
                a.color = 0xff000000 | Integer.parseInt(o.optString("color").replace("#", ""), 16);
            } catch (NumberFormatException x) {
                a.color = 0xff888888;
            }
            acts.add(a);
        }
        for (int i = 0; i < es.length(); i++) {
            JSONObject o = es.optJSONObject(i);
            Entry e = new Entry();
            e.id = o.optString("id");
            e.a = o.optString("a");
            e.s = o.optLong("s");
            e.e = o.isNull("e") ? 0 : o.optLong("e");
            e.n = o.optString("n");
            e.w = o.optString("w");
            e.l = o.optLong("l");
            e.u = o.optLong("u");
            entries.add(e);
        }
    }

    // ---------- waktu ----------
    ZonedDateTime at(long t) {
        return Instant.ofEpochMilli(t).atZone(zone);
    }

    long start(LocalDate d) {
        return d.atStartOfDay(zone).toInstant().toEpochMilli();
    }

    LocalDate day(long t) {
        return at(t).toLocalDate();
    }

    LocalDate monday(long t) {
        LocalDate d = day(t);
        return d.minusDays(d.getDayOfWeek().getValue() - 1);
    }

    static String dur(double ms) {
        long s = (long) Math.floor(Math.max(0, ms) / 1000);
        return s / 3600 + ":" + String.format(Locale.ROOT, "%02d", s % 3600 / 60);
    }

    long ov(Entry x, long a, long b) {
        return Math.max(0, Math.min(x.e == 0 ? now : x.e, b) - Math.max(x.s, a));
    }

    long sum(String aid, long a, long b) {
        long t = 0;
        for (Entry x : entries) if (x.a.equals(aid)) t += ov(x, a, b);
        return t;
    }

    // ---------- target ----------
    double[] goalAt(Act a, LocalDate ws) {
        String best = null, key = ws.toString();
        if (a.goals != null) for (Iterator<String> i = a.goals.keys(); i.hasNext(); ) {
            String k = i.next();
            if (k.compareTo(key) <= 0 && (best == null || k.compareTo(best) > 0)) best = k;
        }
        JSONObject g = best == null ? null : a.goals.optJSONObject(best);
        return g == null ? new double[] { 0, 0 } : new double[] { g.optDouble("min", 0), g.optDouble("max", 0) };
    }

    /** rata-rata per hari selama 7 hari terakhir; -1 bila data belum 2 hari */
    double pace(String aid) {
        JSONObject f = state.optJSONObject("first");
        long first = f != null && f.has(aid) ? f.optLong(aid) : now;
        for (Entry x : entries) if (x.a.equals(aid)) first = Math.min(first, x.s);
        double days = Math.min(7, (now - first) / (double) DAY);
        return days < 2 ? -1 : sum(aid, now - 7 * DAY, now) / days;
    }

    Info info(Act a, LocalDate ws) {
        double[] g = goalAt(a, ws);
        if (g[0] == 0 && g[1] == 0) return null;
        Info i = new Info();
        long s = start(ws), we = start(ws.plusDays(7));
        boolean past = we <= now;
        i.t = sum(a.id, s, we) / MIN * MIN;
        i.lo = Math.round(g[0] * HOUR);
        i.hi = Math.round(g[1] * HOUR);
        i.over = i.hi > 0 && i.t > i.hi;
        i.isShort = i.t < i.lo;
        double p = past ? -1 : pace(a.id), d = Math.max(0, (we - now) / (double) DAY);
        i.last = d <= 1;
        double left = i.hi - i.t, out = p > 0 && i.hi > 0 && !i.over ? now + left / p * DAY : Double.POSITIVE_INFINITY;
        i.warn = out < we;
        if (i.warn) i.out = day((long) out).equals(day(now)) ? "today" : wd(day((long) out));
        i.onPace = p >= 0 && (!i.isShort || i.t + p * d >= i.lo);
        i.perDay = i.last ? left : left / d;
        i.behind = !past && i.isShort && !i.onPace ? (i.lo - i.t) / Math.max(1, d) : 0;
        i.cls = i.over || (past && i.isShort) ? "danger" : i.warn ? "soon" : "";
        i.text = i.over ? dur(i.t - i.hi) + " over limit"
            : i.warn ? (left < MIN ? "Limit reached" : "Runs out " + i.out + " · keep to " + keep(i))
            : i.isShort ? (past ? dur(i.lo - i.t) + " short" : i.onPace ? "On pace · " + dur(i.lo - i.t) + " to go"
                : i.last ? dur(i.lo - i.t) + " to go today" : "Need " + dur(Math.ceil((i.lo - i.t) / d / MIN) * MIN) + "/day to reach " + num(g[0]) + "h")
            : i.hi > 0 && !past ? (i.onPace ? "On pace · " : "") + dur(left) + " left" : i.lo > 0 ? "Goal reached" : "Within limit";
        return i;
    }

    static String keep(Info i) {
        return dur(i.perDay) + (i.last ? " today" : "/day");
    }

    static String wd(LocalDate d) {
        return d.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
    }

    static String num(double v) {
        return v == Math.rint(v) ? String.valueOf((long) v) : String.valueOf(v);
    }

    /** jatah hari ini: sisa target dibagi sisa hari, dikurangi yang sudah tercatat hari ini. k: over, warn, ok, atau '' */
    static final class Share {
        Act a;
        Info i;
        String k, text;
        double left; // ms: yang masih harus dikerjakan, atau sisa jatah
        double cap; // ms: sisa jatah hari ini dari maksimum
        int order;
        boolean todo;
    }

    List<Share> shares() {
        List<Share> out = new ArrayList<>();
        LocalDate ws = monday(now), today = day(now);
        long s = start(ws), t0 = start(today), t1 = start(today.plusDays(1));
        int dl = 8 - today.getDayOfWeek().getValue();
        for (Act a : acts) {
            Info i = a.hidden ? null : info(a, ws);
            if (i == null) continue;
            Share h = new Share();
            h.a = a;
            h.i = i;
            long b = sum(a.id, s, t0), d = sum(a.id, t0, t1);
            h.cap = Math.max(0, (i.hi - b) / (double) dl - d);
            if (b + d < i.lo) {
                double n = (i.lo - b) / (double) dl - d;
                h.todo = n > 0;
                h.left = Math.ceil(n / MIN) * MIN;
                h.k = h.todo ? "" : "ok";
                h.text = h.todo ? dur(h.left) + " to do" : "✓ Today";
                h.order = h.todo ? 2 : 4;
            } else if (i.hi > 0) {
                h.k = i.over ? "over" : i.warn || i.t >= i.hi ? "warn" : "";
                h.left = h.cap;
                h.text = i.over ? dur(i.t - i.hi) + " over" : dur(h.left) + " left";
                h.order = i.over ? 0 : "warn".equals(h.k) ? 1 : 3;
            } else {
                h.k = "ok";
                h.text = "✓ Reached";
                h.order = 5;
            }
            out.add(h);
        }
        return out;
    }

    // ---------- timer ----------
    Act act(String id) {
        for (Act a : acts) if (a.id.equals(id)) return a;
        return null;
    }

    Entry run() {
        Entry r = null;
        for (Entry x : entries) if (x.e == 0 && (r == null || x.s > r.s)) r = x;
        return r;
    }

    boolean overLimit(Act a) {
        Info i = info(a, monday(now));
        return i != null && i.hi > 0 && i.t >= i.hi;
    }

    /** ketukan di widget: mulai, ganti, atau berhenti. Batas minggu habis: ketukan pertama bertanya dulu, 6 detik. */
    void tap(String aid) throws JSONException {
        Act a = act(aid);
        if (a == null) return;
        JSONObject ask = state.optJSONObject("ask");
        state.remove("ask");
        Entry r = run();
        boolean same = r != null && r.a.equals(aid), over = !same && overLimit(a);
        if (over && !(ask != null && aid.equals(ask.optString("id")) && now < ask.optLong("until"))) {
            state.put("ask", obj("id", aid, "until", now + 6000));
            return;
        }
        for (Entry x : new ArrayList<>(entries)) if (x.e == 0) {
            x.u = now;
            if (now - x.s < MIN) {
                entries.remove(x);
                op(x.id, null);
            } else {
                x.e = now;
                op(x.id, x);
            }
        }
        if (!same) {
            Entry x = new Entry();
            x.id = Long.toString(now, 36) + Long.toString((long) (Math.random() * 2e9), 36);
            x.a = aid;
            x.s = x.u = now;
            x.n = "";
            x.l = a.sess;
            x.w = over ? "other" : "";
            entries.add(x);
            op(x.id, x);
        }
        saveEntries();
    }

    /** antrean perubahan dari widget. k: nomor urut, up: sudah terkirim ke server */
    private void op(String id, Entry x) throws JSONException {
        JSONArray ops = arr("ops");
        long k = state.optLong("opN") + 1;
        state.put("opN", k);
        ops.put(obj("k", k, "id", id, "u", now, "day", dayOf(id, x), "rec", x == null ? JSONObject.NULL : x.rec()));
        state.put("ops", ops);
    }

    private String dayOf(String id, Entry x) {
        if (x != null) return day(x.s).toString();
        JSONArray es = arr("entries");
        for (int i = 0; i < es.length(); i++) if (id.equals(es.optJSONObject(i).optString("id"))) return day(es.optJSONObject(i).optLong("s")).toString();
        return day(now).toString();
    }

    void saveEntries() throws JSONException {
        JSONArray out = new JSONArray();
        long from = start(monday(now)) - 15 * DAY;
        for (Entry x : entries) if (x.e == 0 || x.e > from) {
            JSONObject o = x.rec();
            o.put("id", x.id);
            o.put("u", x.u);
            out.put(o);
        }
        state.put("entries", out);
    }

    // ---------- notifikasi ----------
    static final class Row {
        String head, icon, name, value = "";
        boolean red;
        List<String> icons; // satu baris ikon saja
        boolean more;
    }

    static final class Note {
        String tag, icon, title, text = "", view = "timer";
        boolean red;
        List<Row> rows = new ArrayList<>();
    }

    private JSONObject nt() {
        JSONObject o = state.optJSONObject("nt");
        return o == null ? new JSONObject() : o;
    }

    private JSONObject told;

    private boolean once(String key) throws JSONException {
        if (told.has(key)) return false;
        told.put(key, now);
        return true;
    }

    /** notifikasi yang waktunya sudah tiba dan belum pernah dikirim */
    List<Note> due() throws JSONException {
        List<Note> out = new ArrayList<>();
        JSONObject nt = nt();
        told = state.optJSONObject("told");
        if (told == null) told = new JSONObject();
        for (Iterator<String> i = told.keys(); i.hasNext(); ) if (now - told.optLong(i.next()) > 15 * DAY) i.remove();
        state.put("told", told);
        LocalDate today = day(now), ws = monday(now);
        Entry r = run();
        Act a = r == null ? null : act(r.a);
        if (a != null) {
            long end = r.s + r.l * MIN;
            if (nt.optBoolean("sessOn", true) && r.l > 0 && now >= end && now - end < 2 * HOUR && once("s:" + r.id + ":" + r.l)) {
                Note n = note("s" + a.id, a, "session over", dur(r.l * MIN) + " done · timer still running");
                out.add(n);
            }
            long hit = hitAt(a, r);
            if (hit > 0 && nt.optBoolean("maxOn", true)) {
                Info i = info(a, ws);
                long lead = nt.optLong("lead", 15) * MIN, left = hit - now;
                String of = dur(i.t) + " of " + num(goalAt(a, ws)[1]) + "h this week", w = a.id + ":" + ws;
                if (left <= 0) {
                    if (nt.optBoolean("hitOn", true) && -left < 2 * HOUR && once("h:" + w)) {
                        Note n = note(a.id, a, "limit reached", of);
                        n.red = true;
                        out.add(n);
                    }
                } else if (left <= lead) {
                    if (once("l:" + w)) out.add(note(a.id, a, (left + MIN - 1) / MIN + " min left", of));
                } else if (i.warn && nt.optBoolean("paceOn", true) && once("p:" + a.id + ":" + today)) {
                    out.add(note(a.id, a, "runs out " + i.out, dur(left) + " left · keep to " + keep(i)));
                }
            }
        }
        long plan = clock(today, "time", "06:30"), sum = clock(today, "sumTime", "08:00");
        if (nt.optBoolean("minOn", true) && dayOn(today) && now >= plan && now - plan < 4 * HOUR && once("plan:" + today)) {
            Note n = plan();
            if (n != null) out.add(n);
        }
        if (nt.optBoolean("sumOn", true) && today.equals(ws) && now >= sum && now - sum < 12 * HOUR && once("sum:" + today)) {
            Note n = summary();
            if (n != null) out.add(n);
        }
        return out;
    }

    /** kapan batas minggu ini habis bila timer ini terus jalan; 0 = tidak ada batas atau sudah habis sebelum timer mulai */
    private long hitAt(Act a, Entry r) {
        LocalDate ws = monday(now);
        double hi = goalAt(a, ws)[1] * HOUR;
        if (hi == 0) return 0;
        long s = start(ws), from = Math.max(r.s, s), before = sum(a.id, s, now) - ov(r, s, now);
        return before >= hi ? 0 : from + (long) hi - before;
    }

    /** kapan harus bangun lagi untuk notifikasi berikutnya */
    long next() {
        List<Long> t = new ArrayList<>();
        JSONObject nt = nt();
        Entry r = run();
        Act a = r == null ? null : act(r.a);
        if (a != null) {
            if (r.l > 0) t.add(r.s + r.l * MIN);
            long hit = hitAt(a, r);
            if (hit > 0) {
                t.add(hit);
                t.add(hit - nt.optLong("lead", 15) * MIN);
            }
        }
        LocalDate today = day(now);
        for (int i = 0; i < 8; i++) {
            LocalDate d = today.plusDays(i);
            if (nt.optBoolean("minOn", true) && dayOn(d)) t.add(clock(d, "time", "06:30"));
            if (nt.optBoolean("sumOn", true) && d.getDayOfWeek().getValue() == 1) t.add(clock(d, "sumTime", "08:00"));
        }
        long best = 0;
        for (long x : t) if (x > now && (best == 0 || x < best)) best = x;
        return best;
    }

    private boolean dayOn(LocalDate d) {
        JSONArray l = nt().optJSONArray("days");
        if (l == null) return true;
        for (int i = 0; i < l.length(); i++) if (l.optInt(i) == d.getDayOfWeek().getValue() - 1) return true;
        return false;
    }

    private long clock(LocalDate d, String key, String def) {
        String[] p = nt().optString(key, def).split(":");
        return d.atTime(Integer.parseInt(p[0]), Integer.parseInt(p[1])).atZone(zone).toInstant().toEpochMilli();
    }

    private static Note note(String tag, Act a, String title, String text) {
        Note n = new Note();
        n.tag = tag;
        n.icon = a.icon;
        n.title = a.name + ": " + title;
        n.text = text;
        return n;
    }

    private static Row row(Act a, String value, boolean red) {
        Row r = new Row();
        r.icon = a.icon;
        r.name = a.name;
        r.value = value;
        r.red = red;
        return r;
    }

    private static Row head(String s) {
        Row r = new Row();
        r.head = s;
        return r;
    }

    private static Row icons(List<Act> l, boolean more) {
        Row r = new Row();
        r.icons = new ArrayList<>();
        r.more = more;
        for (Act a : l) r.icons.add(a.icon);
        return r;
    }

    /** jatah hari ini; yang masih aman tidak ditulis. null bila semua aman */
    Note plan() {
        List<Share> todo = new ArrayList<>(), lim = new ArrayList<>();
        for (Share s : shares()) {
            if (s.todo) todo.add(s);
            else if (s.i.hi > 0 && (s.i.t >= s.i.hi || s.i.warn)) lim.add(s);
        }
        if (todo.isEmpty() && lim.isEmpty()) return null;
        Collections.sort(todo, (p, q) -> Double.compare(q.left, p.left));
        Collections.sort(lim, Comparator.comparingInt(p -> p.i.t >= p.i.hi ? 0 : 1));
        Note n = new Note();
        n.tag = "plan";
        n.icon = "🎯";
        n.title = "Today's plan";
        // tinggi notifikasi terbatas (sekitar 256dp): paling banyak 5 baris To do dan 3 baris Limits
        List<String> sum = new ArrayList<>();
        if (!todo.isEmpty()) {
            n.rows.add(head("To do"));
            int max = todo.size() > 5 ? 4 : todo.size();
            for (Share s : todo.subList(0, max)) n.rows.add(row(s.a, dur(s.left), false));
            if (todo.size() > max) n.rows.add(icons(acts(todo.subList(max, todo.size())), true));
            sum.add(todo.size() + " to do");
        }
        if (!lim.isEmpty()) {
            n.rows.add(head("Limits"));
            int max = lim.size() > 3 ? 2 : lim.size();
            for (Share s : lim.subList(0, max)) {
                boolean used = s.i.t >= s.i.hi;
                n.rows.add(row(s.a, used ? "used up" : "max " + dur(s.cap), used));
            }
            if (lim.size() > max) n.rows.add(icons(acts(lim.subList(max, lim.size())), true));
            sum.add(lim.size() + (lim.size() == 1 ? " limit" : " limits"));
        }
        n.text = String.join(" · ", sum);
        return n;
    }

    private static List<Act> acts(List<Share> l) {
        List<Act> o = new ArrayList<>();
        for (Share s : l) o.add(s.a);
        return o;
    }

    /** hasil minggu lalu; null bila tidak ada catatan atau target */
    Note summary() {
        LocalDate ws = monday(now).minusDays(7), pw = ws.minusDays(7);
        List<Act> ok = new ArrayList<>();
        List<Row> miss = new ArrayList<>();
        Act big = null;
        long diff = 0, any = 0;
        for (Entry x : entries) any += ov(x, start(ws), start(ws.plusDays(7)));
        for (Act a : acts) {
            Info i = a.hidden ? null : info(a, ws);
            if (i == null) continue;
            if (i.over) miss.add(row(a, dur(i.t - i.hi) + " over", true));
            else if (i.isShort) miss.add(row(a, dur(i.lo - i.t) + " short", false));
            else ok.add(a);
            long d = i.t - sum(a.id, start(pw), start(ws)) / MIN * MIN;
            if (Math.abs(d) > Math.abs(diff)) {
                diff = d;
                big = a;
            }
        }
        int all = ok.size() + miss.size();
        if (any == 0 || all == 0) return null;
        Note n = new Note();
        n.tag = "sum";
        n.icon = "📊";
        n.view = "report";
        n.title = "Last week: " + ok.size() + " of " + all + " goals reached";
        if (!ok.isEmpty()) {
            n.rows.add(head("Reached"));
            n.rows.add(icons(ok, false));
        }
        if (!miss.isEmpty()) {
            n.rows.add(head("Missed"));
            n.rows.addAll(miss.subList(0, Math.min(4, miss.size())));
        }
        if (big != null) {
            n.rows.add(head("Biggest change"));
            n.rows.add(row(big, (diff > 0 ? "↑ " : "↓ ") + dur(Math.abs(diff)), false));
        }
        n.text = miss.isEmpty() ? "All goals reached" : miss.size() + " missed";
        return n;
    }

    // ---------- widget ----------
    static final class Tile {
        Act a;
        String label, badge = "", k = ""; // k: ok, warn, over
        boolean on, ask, sug;
        int pct = -1;
        long since, until; // penghitung: sejak kapan, dan kapan batas sesi habis
    }

    List<Tile> tiles() {
        List<String> sel = new ArrayList<>();
        JSONArray l = nt().optJSONArray("sel");
        for (int i = 0; l != null && i < l.length(); i++) {
            Act a = act(l.optString(i));
            if (a != null && !a.hidden) sel.add(a.id);
        }
        if (sel.isEmpty()) for (Act a : acts) if (!a.hidden) sel.add(a.id);
        Entry r = run();
        // yang sedang jalan pindah ke depan hanya kalau tidak ada di 8 ubin pertama
        if (r != null && act(r.a) != null && sel.indexOf(r.a) >= 8) sel.remove(r.a);
        if (r != null && act(r.a) != null && !sel.contains(r.a)) sel.add(0, r.a);
        JSONObject q = state.optJSONObject("ask");
        String ask = q != null && now < q.optLong("until") ? q.optString("id") : null, sug = null;
        LocalDate ws = monday(now);
        Map<String, Info> info = new HashMap<>();
        double most = 0;
        for (String id : sel) {
            Info i = info(act(id), ws);
            info.put(id, i);
            if (ask != null && i != null && i.behind > most && sel.indexOf(id) < 8 && !id.equals(ask) && (r == null || !r.a.equals(id))) {
                most = i.behind;
                sug = id;
            }
        }
        List<Tile> out = new ArrayList<>();
        boolean sess = nt().optBoolean("sessOn", true);
        for (String id : sel) {
            Tile t = new Tile();
            t.a = act(id);
            Info i = info.get(id);
            t.on = r != null && r.a.equals(id);
            t.ask = id.equals(ask);
            t.sug = id.equals(sug);
            t.label = t.ask ? "Tap again" : brief(t.a.name, 13);
            t.badge = t.ask ? "Limit" : t.sug ? "Instead" : "";
            if (i != null) {
                t.pct = (int) Math.min(100, Math.floor(i.t * 100.0 / (i.hi > 0 ? i.hi : i.lo)));
                t.k = i.over ? "over" : i.hi > 0 && i.warn ? "warn" : i.lo > 0 && !i.isShort ? "ok" : "";
            }
            if (t.on) {
                t.since = r.s;
                if (sess && r.l > 0) {
                    t.until = r.s + r.l * MIN;
                    if (t.until <= now) t.label = "Time's up";
                }
            }
            out.add(t);
        }
        return out;
    }

    /** nama panjang disingkat per kata, bukan dipotong: Self Development jadi Self Dev. */
    static String brief(String n, int max) {
        if (n.length() < max) return n;
        String[] w = n.split(" ");
        return w.length < 2 ? n : w[0] + " " + (w[1].length() > 4 ? w[1].substring(0, 3) + "." : w[1]);
    }

    // ---------- alat ----------
    private JSONArray arr(String k) {
        JSONArray a = state.optJSONArray(k);
        return a == null ? new JSONArray() : a;
    }

    static JSONObject obj(Object... kv) {
        JSONObject o = new JSONObject();
        try {
            for (int i = 0; i < kv.length; i += 2) o.put((String) kv[i], kv[i + 1]);
        } catch (JSONException e) {
            throw new IllegalArgumentException(e);
        }
        return o;
    }
}
