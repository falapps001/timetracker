package io.github.falapps001.timetracker;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.junit.Assume.assumeTrue;

import android.content.Context;
import java.io.IOException;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.Socket;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;

/** Butuh emulator Firebase (dilewati bila tidak jalan):  npx firebase-tools emulators:start --only auth,firestore --project demo-tt */
@RunWith(RobolectricTestRunner.class)
public class SyncTest {

    private final Context c = RuntimeEnvironment.getApplication();
    private String uid, id, days;

    @Before
    public void akun() throws Exception {
        try (Socket a = new Socket("127.0.0.1", 8080); Socket b = new Socket("127.0.0.1", 9099)) {
            assertTrue(a.isConnected() && b.isConnected());
        } catch (IOException e) {
            assumeTrue("emulator Firebase tidak jalan", false);
        }
        Sync.TOKEN_URL = "http://127.0.0.1:9099/securetoken.googleapis.com/v1/token";
        Sync.STORE_URL = "http://127.0.0.1:8080/v1/";
        JSONObject u = new JSONObject(http("POST", "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=k", null, "{\"returnSecureToken\":true}"));
        uid = u.getString("localId");
        id = u.getString("idToken");
        days = "http://127.0.0.1:8080/v1/projects/demo-tt/databases/(default)/documents/users/" + uid + "/";
        Engine.edit(c, s -> {
            s.put("acts", new JSONArray().put(activity("a")).put(activity("b"))).put("entries", new JSONArray()).put("nt", new JSONObject());
            s.put("auth", Core.obj("uid", uid, "token", u.getString("refreshToken"), "key", "k", "project", "demo-tt", "device", "hp", "cursor", 0, "push", ""));
        });
    }

    private static JSONObject activity(String id) {
        return Core.obj("id", id, "name", id, "icon", id, "color", "#112233", "goals", new JSONObject(), "u", 1);
    }

    @Test
    public void kirimDanAmbil() throws Exception {
        // catatan lain di hari yang sama, ditulis laptop
        long now = System.currentTimeMillis();
        String today = Engine.core(Engine.load(c)).day(now).toString();
        put("days/" + today, "{\"fields\":{\"u\":{\"timestampValue\":\"2020-01-01T00:00:00.000001Z\"},\"entries\":{\"mapValue\":{\"fields\":{\"lap\":" + rec("b", now - 7200000, now - 3600000, now - 3600000, false) + "}}}}}");
        Engine.tap(c, "a");
        assertTrue(Sync.run(c));
        JSONObject doc = new JSONObject(http("GET", days + "days/" + today, id, null)).getJSONObject("fields");
        JSONObject es = Sync.decode(doc).getJSONObject("entries");
        assertEquals("catatan laptop tidak tertimpa", 2, es.length());
        String mine = Engine.core(Engine.load(c)).run().id;
        assertTrue(es.getJSONObject(mine).isNull("e"));
        assertFalse(es.getJSONObject(mine).getBoolean("del"));
        assertTrue("sudah terkirim, tetapi tetap menunggu app.js", Engine.load(c).getJSONArray("ops").getJSONObject(0).getBoolean("up"));
        assertEquals("catatan laptop ikut masuk", 2, Engine.core(Engine.load(c)).entries.size());

        // laptop mengganti timer; widget mengikuti
        long later = now + 5000;
        put("days/" + today, "{\"fields\":{\"u\":{\"timestampValue\":\"" + java.time.Instant.ofEpochMilli(later) + "\"},\"entries\":{\"mapValue\":{\"fields\":{\"" + mine + "\":"
            + rec("a", now, later, later, false) + ",\"lap2\":" + rec("b", later, 0, later, false) + ",\"lap\":" + rec("b", 0, 0, later, true) + "}}}}}");
        assertTrue(Sync.run(c));
        Core k = Engine.core(Engine.load(c));
        assertEquals("b", k.run().a);
        assertEquals("catatan yang dihapus di laptop hilang", 2, k.entries.size());
        long cursor = Engine.load(c).getJSONObject("auth").getLong("cursor");
        assertEquals(later * 1000, cursor / 1000 * 1000);

        // berhenti sebelum 1 menit: dihapus juga di server
        Engine.tap(c, "b");
        assertNull(Engine.core(Engine.load(c)).run());
        assertTrue(Sync.run(c));
        es = Sync.decode(new JSONObject(http("GET", days + "days/" + today, id, null)).getJSONObject("fields")).getJSONObject("entries");
        assertTrue(es.getJSONObject("lap2").getBoolean("del"));
        assertNull("tidak hidup lagi", Engine.core(Engine.load(c)).run());
    }

    @Test
    public void aktivitasDanToken() throws Exception {
        put("meta/acts", "{\"fields\":{\"acts\":{\"mapValue\":{\"fields\":{\"a\":{\"mapValue\":{\"fields\":{\"name\":{\"stringValue\":\"Baru\"},\"icon\":{\"stringValue\":\"x\"},\"color\":{\"stringValue\":\"#ff0000\"},\"u\":{\"integerValue\":\"5\"}}}}}}}}}");
        assertTrue(Sync.run(c));
        assertEquals("Baru", Engine.core(Engine.load(c)).act("a").name);
        assertTrue(Sync.register(c, "token-fcm"));
        assertTrue(http("GET", days + "devices/hp", id, null).contains("token-fcm"));
    }

    @Test
    public void gagalTidakMembuangAntrean() throws Exception {
        Engine.tap(c, "a");
        Sync.STORE_URL = "http://127.0.0.1:1/v1/";
        assertFalse(Sync.run(c));
        JSONArray ops = Engine.load(c).getJSONArray("ops");
        assertEquals(1, ops.length());
        assertFalse(ops.getJSONObject(0).optBoolean("up"));
    }

    private static String rec(String a, long s, long e, long u, boolean del) {
        return "{\"mapValue\":{\"fields\":{\"a\":{\"stringValue\":\"" + a + "\"},\"s\":{\"integerValue\":\"" + s + "\"},\"e\":" + (e == 0 ? "{\"nullValue\":null}" : "{\"integerValue\":\"" + e + "\"}")
            + ",\"n\":{\"stringValue\":\"\"},\"u\":{\"integerValue\":\"" + u + "\"},\"del\":{\"booleanValue\":" + del + "}}}}";
    }

    private void put(String path, String body) throws Exception {
        String db = "projects/demo-tt/databases/(default)/documents";
        JSONObject doc = new JSONObject(body).put("name", db + "/users/" + uid + "/" + path);
        http("POST", Sync.STORE_URL + db + ":commit", id, Core.obj("writes", new JSONArray().put(Core.obj("update", doc))).toString());
    }


    static String http(String method, String url, String bearer, String body) throws IOException {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        h.setRequestMethod(method);
        if (bearer != null) h.setRequestProperty("Authorization", "Bearer " + bearer);
        if (body != null) {
            h.setDoOutput(true);
            h.setRequestProperty("Content-Type", "application/json");
            try (OutputStream o = h.getOutputStream()) {
                o.write(body.getBytes(StandardCharsets.UTF_8));
            }
        }
        if (h.getResponseCode() >= 300) throw new IOException(h.getResponseCode() + " " + new String(h.getErrorStream().readAllBytes(), StandardCharsets.UTF_8));
        return new String(h.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
    }
}
