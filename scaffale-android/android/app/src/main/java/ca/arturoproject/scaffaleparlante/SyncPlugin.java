package ca.arturoproject.scaffaleparlante;

import android.Manifest;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.nearby.Nearby;
import com.google.android.gms.nearby.connection.AdvertisingOptions;
import com.google.android.gms.nearby.connection.ConnectionInfo;
import com.google.android.gms.nearby.connection.ConnectionLifecycleCallback;
import com.google.android.gms.nearby.connection.ConnectionResolution;
import com.google.android.gms.nearby.connection.ConnectionsClient;
import com.google.android.gms.nearby.connection.DiscoveredEndpointInfo;
import com.google.android.gms.nearby.connection.DiscoveryOptions;
import com.google.android.gms.nearby.connection.EndpointDiscoveryCallback;
import com.google.android.gms.nearby.connection.Payload;
import com.google.android.gms.nearby.connection.PayloadCallback;
import com.google.android.gms.nearby.connection.PayloadTransferUpdate;
import com.google.android.gms.nearby.connection.Strategy;
import java.nio.charset.StandardCharsets;

/**
 * v1.22: telefono e tablet insieme, SENZA internet.
 * Usa Google Nearby Connections (Bluetooth + Wi-Fi diretto tra i due dispositivi). Il collegamento è cifrato da Nearby;
 * l'abbinamento si conferma con lo stesso codice mostrato sui due schermi. I dati passano solo tra i due dispositivi.
 * Questo modulo trasporta solo testo: chi si fida di chi, e cosa si unisce, lo decide app.js.
 */
@CapacitorPlugin(
    name = "Sync",
    permissions = {
        @Permission(alias = "bt", strings = { Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_ADVERTISE, Manifest.permission.BLUETOOTH_CONNECT }),
        @Permission(alias = "wifi", strings = { Manifest.permission.NEARBY_WIFI_DEVICES }),
        @Permission(alias = "loc", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }),
        @Permission(alias = "locc", strings = { Manifest.permission.ACCESS_COARSE_LOCATION })
    }
)
public class SyncPlugin extends Plugin {
    private static final String SERVICE = "ca.arturoproject.scaffaleparlante.sync";
    private static final int MAX = 60000;
    private ConnectionsClient cc;
    private String myName = "ECCOLO";

    @Override
    public void load() {
        cc = Nearby.getConnectionsClient(getContext());
    }

    @Override
    protected void handleOnDestroy() {
        try { cc.stopAllEndpoints(); cc.stopAdvertising(); cc.stopDiscovery(); } catch (Exception ignored) { }
    }

    private String[] aliases() {
        int v = Build.VERSION.SDK_INT;
        if (v >= 33) return new String[] { "bt", "wifi" };
        if (v >= 31) return new String[] { "bt", "loc" };
        if (v >= 29) return new String[] { "loc" };
        return new String[] { "locc" };
    }

    private boolean granted() {
        for (String a : aliases()) if (getPermissionState(a) != PermissionState.GRANTED) return false;
        return true;
    }

    private void okResult(PluginCall call, boolean ok) {
        JSObject r = new JSObject();
        r.put("ok", ok);
        call.resolve(r);
    }

    private static String err(Exception e) {
        if (e instanceof ApiException) return "nearby:" + ((ApiException) e).getStatusCode();
        return "nearby";
    }

    /** servizi Google Play presenti? (senza, Nearby non c'è) */
    @PluginMethod
    public void avail(PluginCall call) {
        int r = GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(getContext());
        okResult(call, r == ConnectionResult.SUCCESS);
    }

    /** solo controllo, senza mostrare richieste (per i tentativi automatici sullo schermo del pubblico) */
    @PluginMethod
    public void check(PluginCall call) {
        okResult(call, granted());
    }

    @PluginMethod
    public void perms(PluginCall call) {
        if (granted()) { okResult(call, true); return; }
        requestPermissionForAliases(aliases(), call, "permsCb");
    }

    @PermissionCallback
    private void permsCb(PluginCall call) {
        okResult(call, granted());
    }

    @PluginMethod
    public void start(PluginCall call) {
        if (!granted()) { call.reject("perm"); return; }
        String n = call.getString("name", "ECCOLO");
        myName = n.length() > 40 ? n.substring(0, 40) : n;
        cc.stopAdvertising();
        cc.stopDiscovery();
        AdvertisingOptions ao = new AdvertisingOptions.Builder().setStrategy(Strategy.P2P_POINT_TO_POINT).build();
        DiscoveryOptions dop = new DiscoveryOptions.Builder().setStrategy(Strategy.P2P_POINT_TO_POINT).build();
        cc.startAdvertising(myName, SERVICE, life, ao)
            .addOnSuccessListener(a -> cc.startDiscovery(SERVICE, disc, dop)
                .addOnSuccessListener(b -> call.resolve())
                .addOnFailureListener(e -> call.reject(err(e))))
            .addOnFailureListener(e -> call.reject(err(e)));
    }

    /** collegati: niente più ricerca (lascia tutta la banda al collegamento) */
    @PluginMethod
    public void stopScan(PluginCall call) {
        cc.stopAdvertising();
        cc.stopDiscovery();
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        cc.stopAllEndpoints();
        cc.stopAdvertising();
        cc.stopDiscovery();
        call.resolve();
    }

    @PluginMethod
    public void connect(PluginCall call) {
        String id = call.getString("id");
        if (id == null) { call.reject("id"); return; }
        cc.requestConnection(myName, id, life)
            .addOnSuccessListener(a -> call.resolve())
            .addOnFailureListener(e -> call.reject(err(e)));
    }

    @PluginMethod
    public void accept(PluginCall call) {
        String id = call.getString("id");
        if (id == null) { call.reject("id"); return; }
        cc.acceptConnection(id, pay)
            .addOnSuccessListener(a -> call.resolve())
            .addOnFailureListener(e -> call.reject(err(e)));
    }

    @PluginMethod
    public void reject(PluginCall call) {
        String id = call.getString("id");
        if (id == null) { call.reject("id"); return; }
        cc.rejectConnection(id);
        call.resolve();
    }

    @PluginMethod
    public void disconnect(PluginCall call) {
        String id = call.getString("id");
        if (id == null) { call.reject("id"); return; }
        cc.disconnectFromEndpoint(id);
        // Nearby non avvisa chi chiude: lo avvisiamo noi
        JSObject o = new JSObject();
        o.put("id", id);
        notifyListeners("gone", o);
        call.resolve();
    }

    @PluginMethod
    public void send(PluginCall call) {
        String id = call.getString("id");
        String data = call.getString("data");
        if (id == null || data == null) { call.reject("args"); return; }
        byte[] b = data.getBytes(StandardCharsets.UTF_8);
        if (b.length > MAX || b.length > ConnectionsClient.MAX_BYTES_DATA_SIZE) { call.reject("big"); return; }
        cc.sendPayload(id, Payload.fromBytes(b))
            .addOnSuccessListener(a -> call.resolve())
            .addOnFailureListener(e -> call.reject(err(e)));
    }

    private final EndpointDiscoveryCallback disc = new EndpointDiscoveryCallback() {
        @Override
        public void onEndpointFound(String id, DiscoveredEndpointInfo info) {
            JSObject o = new JSObject();
            o.put("id", id);
            o.put("name", info.getEndpointName());
            notifyListeners("found", o);
        }

        @Override
        public void onEndpointLost(String id) { }
    };

    private final ConnectionLifecycleCallback life = new ConnectionLifecycleCallback() {
        @Override
        public void onConnectionInitiated(String id, ConnectionInfo info) {
            JSObject o = new JSObject();
            o.put("id", id);
            o.put("name", info.getEndpointName());
            o.put("token", info.getAuthenticationDigits());
            // stessi byte ai due capi di QUESTO collegamento: il riconoscimento con la chiave vi si lega
            byte[] raw = info.getRawAuthenticationToken();
            StringBuilder h = new StringBuilder();
            if (raw != null) for (byte b : raw) h.append(String.format("%02x", b));
            o.put("raw", h.toString());
            notifyListeners("init", o);
        }

        @Override
        public void onConnectionResult(String id, ConnectionResolution r) {
            JSObject o = new JSObject();
            o.put("id", id);
            o.put("ok", r.getStatus().isSuccess());
            notifyListeners("result", o);
        }

        @Override
        public void onDisconnected(String id) {
            JSObject o = new JSObject();
            o.put("id", id);
            notifyListeners("gone", o);
        }
    };

    private final PayloadCallback pay = new PayloadCallback() {
        @Override
        public void onPayloadReceived(String id, Payload p) {
            if (p.getType() != Payload.Type.BYTES) return;
            byte[] b = p.asBytes();
            if (b == null || b.length > MAX) return;
            JSObject o = new JSObject();
            o.put("id", id);
            o.put("data", new String(b, StandardCharsets.UTF_8));
            notifyListeners("msg", o);
        }

        @Override
        public void onPayloadTransferUpdate(String id, PayloadTransferUpdate u) { }
    };
}
