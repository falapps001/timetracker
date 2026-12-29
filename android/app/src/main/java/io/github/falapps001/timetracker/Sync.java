package io.github.falapps001.timetracker;

import android.content.Context;
import android.util.Log;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.ProtocolException;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Sinkron dengan Firestore saat aplikasi tertutup, lewat REST. Bentuk datanya sama dengan data.js (lihat bagian atas berkas itu).
 * Saat aplikasi dibuka, app.js tetap menyinkronkan semuanya sendiri; di sini hanya 3 minggu terakhir untuk widget dan notifikasi.
 */
final class Sync {

    /** diganti oleh tes */
    static String TOKEN_URL = "https://securetoken.googleapis.com/v1/token", STORE_URL = "https://firestore.googleapis.com/v1/";

    private static String token, tokenOf;
    private static long tokenEnd;

    /** true bila berhasil atau memang tidak ada yang perlu dilakukan; false = coba lagi nanti */
    static synchronized boolean run(Context c) {
        JSONObject s = Engine.load(c), auth = s.optJSONObject("auth");
        if (auth == null) return true;
        try {
            String db = "projects/" + auth.getString("project") + "/databases/(default)/documents", user = db + "/users/" + auth.getString("uid");
            String t = token(auth);
            boolean sent = upload(c, t, db, user, s.optJSONArray("ops"));
            boolean got = download(c, t, user, auth);
            if (got) Engine.refresh(c);
            if (got && Engine.onChange != null) Engine.onChange.run();
            if (sent && !auth.optString("push").isEmpty()) http("POST", auth.getString("push"), t, auth.optString("device"));
            return true;
        } catch (IOException | JSONException | RuntimeException e) {
            Log.w(Engine.TAG, "sinkron di latar belakang gagal", e);
            return false;
        }
    }

    private static String token(JSONObject auth) throws IOException, JSONException {
        String refresh = auth.getString("token");
        if (token != null && refresh.equals(tokenOf) && System.currentTimeMillis() < tokenEnd) return token;
        JSONObject r = new JSONObject(http("POST", TOKEN_URL + "?key=" + auth.getString("key"), null,
            "grant_type=refresh_token&refresh_token=" + URLEncoder.encode(refresh, "UTF-8")));
        token = r.getString("id_token");
        tokenOf = refresh;
        tokenEnd = System.currentTimeMillis() + (r.optLong("expires_in", 3600) - 300) * 1000;
        return token;
    }

    // ---------- kirim ----------
    private static boolean upload(Context c, String t, String db, String user, JSONArray ops) throws IOException, JSONException {
        JSONArray writes = new JSONArray();
        Set<Long> done = new HashSet<>();
        for (int i = 0; ops != null && i < ops.length(); i++) {
            JSONObject o = ops.getJSONObject(i);
            if (o.optBoolean("up")) continue;
            writes.put(write(user, o));
            done.add(o.getLong("k"));
        }
        if (writes.length() == 0) return false;
        http("POST", STORE_URL + db + ":commit", t, Core.obj("writes", writes).toString());
        Engine.edit(c, s -> {
            JSONArray now = s.optJSONArray("ops");
            for (int i = 0; now != null && i < now.length(); i++) if (done.contains(now.getJSONObject(i).getLong("k"))) now.getJSONObject(i).put("up", true);
        });
        return true;
    }

    /** satu catatan di days/{tanggal}, tanpa menyentuh catatan lain di dokumen itu */
    static JSONObject write(String user, JSONObject o) throws JSONException {
        JSONObject rec = o.isNull("rec") ? Core.obj("del", true) : new JSONObject(o.getJSONObject("rec").toString()).put("del", false);
        rec.put("u", o.getLong("u"));
        String id = o.getString("id");
        return Core.obj("update", Core.obj("name", user + "/days/" + o.getString("day"), "fields", Core.obj("entries", map(Core.obj(id, map(encode(rec)))))),
            "updateMask", Core.obj("fieldPaths", new JSONArray().put("entries.`" + id + "`")),
            "updateTransforms", new JSONArray().put(Core.obj("fieldPath", "u", "setToServerValue", "REQUEST_TIME")));
    }

    private static JSONObject map(JSONObject fields) {
        return Core.obj("mapValue", Core.obj("fields", fields));
    }

    private static JSONObject encode(JSONObject o) throws JSONException {
        JSONObject r = new JSONObject();
        for (Iterator<String> i = o.keys(); i.hasNext(); ) {
            String k = i.next();
            Object v = o.get(k);
            r.put(k, v == JSONObject.NULL ? Core.obj("nullValue", JSONObject.NULL) : v instanceof Boolean ? Core.obj("booleanValue", v)
                : v instanceof Number ? Core.obj("integerValue", String.valueOf(((Number) v).longValue())) : Core.obj("stringValue", v));
        }
        return r;
    }

    // ---------- ambil ----------
    private static boolean download(Context c, String t, String user, JSONObject auth) throws IOException, JSONException {
        long cursor = auth.optLong("cursor"); // mikrodetik, waktu server
        Instant from = cursor > 0 ? Instant.ofEpochSecond(cursor / 1_000_000, cursor % 1_000_000 * 1000) : Instant.now().minusSeconds(21 * 86400);
        JSONObject q = Core.obj("structuredQuery", Core.obj("from", new JSONArray().put(Core.obj("collectionId", "days")),
            "where", Core.obj("fieldFilter", Core.obj("field", Core.obj("fieldPath", "u"), "op", "GREATER_THAN", "value", Core.obj("timestampValue", from.toString())))));
        JSONArray rows = new JSONArray(http("POST", STORE_URL + user + ":runQuery", t, q.toString()));
        JSONObject acts = null;
        try {
            acts = decode(new JSONObject(http("GET", STORE_URL + user + "/meta/acts", t, null)).optJSONObject("fields")).optJSONObject("acts");
        } catch (Missing e) {
            // akun baru: belum ada daftar aktivitas di server
        }
        JSONObject remote = acts;
        boolean[] changed = { false };
        Engine.edit(c, s -> {
            JSONObject a = s.optJSONObject("auth");
            if (a == null || !a.optString("uid").equals(auth.optString("uid"))) return; // keluar akun selagi mengambil
            changed[0] = merge(s, rows, remote);
        });
        return changed[0];
    }

    static boolean merge(JSONObject s, JSONArray rows, JSONObject acts) throws JSONException {
        boolean changed = false;
        Core k = new Core(s, System.currentTimeMillis(), ZoneId.systemDefault());
        long cursor = s.getJSONObject("auth").optLong("cursor");
        for (int i = 0; i < rows.length(); i++) {
            JSONObject doc = rows.getJSONObject(i).optJSONObject("document");
            if (doc == null) continue;
            String day = doc.getString("name").substring(doc.getString("name").lastIndexOf('/') + 1);
            JSONObject f = decode(doc.optJSONObject("fields")), es = f.optJSONObject("entries");
            if (f.has("u")) {
                Instant u = Instant.parse(f.getString("u"));
                cursor = Math.max(cursor, u.getEpochSecond() * 1_000_000 + u.getNano() / 1000);
            }
            for (Iterator<String> it = es == null ? new JSONObject().keys() : es.keys(); it.hasNext(); ) {
                String id = it.next();
                JSONObject r = es.getJSONObject(id);
                Core.Entry x = null;
                for (Core.Entry e : k.entries) if (e.id.equals(id)) x = e;
                if (x != null && x.u >= r.optLong("u") || deletedHere(s, id, r.optLong("u"))) continue;
                if (r.optBoolean("del")) {
                    if (x == null || !k.day(x.s).toString().equals(day)) continue; // sudah pindah ke hari lain
                    k.entries.remove(x);
                } else {
                    if (x == null) k.entries.add(x = new Core.Entry());
                    x.id = id;
                    x.a = r.optString("a");
                    x.s = r.optLong("s");
                    x.e = r.isNull("e") ? 0 : r.optLong("e");
                    x.n = r.optString("n");
                    x.w = r.optString("w");
                    x.l = r.optLong("l");
                    x.u = r.optLong("u");
                }
                changed = true;
            }
        }
        // dua perangkat bisa memulai timer berbeda: yang lama dihentikan saat yang terbaru dimulai (app.js yang mencatatnya ke server)
        Core.Entry run = k.run();
        for (Core.Entry x : k.entries) if (x.e == 0 && x != run) x.e = run.s;
        k.saveEntries();
        s.getJSONObject("auth").put("cursor", cursor);

        JSONArray list = s.optJSONArray("acts");
        if (list == null) s.put("acts", list = new JSONArray());
        for (Iterator<String> it = acts == null ? new JSONObject().keys() : acts.keys(); it.hasNext(); ) {
            String id = it.next();
            JSONObject r = acts.getJSONObject(id), a = null;
            for (int i = 0; i < list.length(); i++) if (list.getJSONObject(i).optString("id").equals(id)) a = list.getJSONObject(i);
            if (a != null && a.optLong("u") >= r.optLong("u")) continue;
            if (a == null) list.put(a = Core.obj("id", id));
            for (String f : new String[] { "name", "icon", "color", "hidden", "kind", "sess", "goals", "u" }) if (r.has(f)) a.put(f, r.get(f));
            changed = true;
        }
        return changed;
    }

    private static boolean deletedHere(JSONObject s, String id, long u) throws JSONException {
        JSONArray ops = s.optJSONArray("ops");
        for (int i = 0; ops != null && i < ops.length(); i++) {
            JSONObject o = ops.getJSONObject(i);
            if (o.isNull("rec") && id.equals(o.optString("id")) && o.optLong("u") >= u) return true;
        }
        return false;
    }

    static JSONObject decode(JSONObject fields) throws JSONException {
        JSONObject r = new JSONObject();
        for (Iterator<String> i = fields == null ? r.keys() : fields.keys(); i.hasNext(); ) {
            String k = i.next();
            r.put(k, value(fields.getJSONObject(k)));
        }
        return r;
    }

    private static Object value(JSONObject v) throws JSONException {
        String type = v.keys().next();
        switch (type) {
            case "nullValue": return JSONObject.NULL;
            case "integerValue": return Long.parseLong(v.getString(type));
            case "mapValue": return decode(v.getJSONObject(type).optJSONObject("fields"));
            default: return v.get(type);
        }
    }

    // ---------- token FCM perangkat ini, dibaca oleh worker/ ----------
    static synchronized boolean register(Context c, String fcm) {
        JSONObject auth = Engine.load(c).optJSONObject("auth");
        if (auth == null) return false;
        try {
            String db = "projects/" + auth.getString("project") + "/databases/(default)/documents";
            JSONObject w = Core.obj("update", Core.obj("name", db + "/users/" + auth.getString("uid") + "/devices/" + auth.getString("device"),
                "fields", Core.obj("fcm", Core.obj("stringValue", fcm))), "updateMask", Core.obj("fieldPaths", new JSONArray().put("fcm")));
            http("POST", STORE_URL + db + ":commit", token(auth), Core.obj("writes", new JSONArray().put(w)).toString());
            return true;
        } catch (IOException | JSONException e) {
            Log.w(Engine.TAG, "token FCM belum terdaftar", e);
            return false;
        }
    }

    private static final class Missing extends IOException {}

    private static String http(String method, String url, String bearer, String body) throws IOException {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        try {
            h.setConnectTimeout(15_000);
            h.setReadTimeout(20_000);
            h.setRequestMethod(method);
            if (bearer != null) h.setRequestProperty("Authorization", "Bearer " + bearer);
            if (body != null) {
                h.setDoOutput(true);
                h.setRequestProperty("Content-Type", body.startsWith("{") ? "application/json" : body.startsWith("grant_type") ? "application/x-www-form-urlencoded" : "text/plain");
                try (OutputStream o = h.getOutputStream()) {
                    o.write(body.getBytes(StandardCharsets.UTF_8));
                }
            }
            int code = h.getResponseCode();
            if (code == 404) throw new Missing();
            if (code >= 300) throw new ProtocolException(method + " " + new URL(url).getHost() + ": " + code);
            try (InputStream in = h.getInputStream()) {
                return new String(in.readAllBytes(), StandardCharsets.UTF_8);
            }
        } finally {
            h.disconnect();
        }
    }
}
