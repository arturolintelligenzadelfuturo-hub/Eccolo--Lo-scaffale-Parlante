package ca.arturoproject.scaffaleparlante;

import android.app.ActivityManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.ConnectivityManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;
import androidx.core.content.pm.PackageInfoCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.lang.ref.WeakReference;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * v1.28: aggiornamenti dalla pagina del codice su GitHub.
 * Unico uso di internet dell'app. Chiede qual è l'ultima versione e scarica l'APK: non invia dati del negozio.
 * L'APK si installa solo se ha lo stesso nome di pacchetto, un numero di versione più alto e la STESSA firma di questa app
 * (e Android lo ricontrolla quando installa).
 */
@CapacitorPlugin(name = "Aggiorna")
public class AggiornaPlugin extends Plugin {
    private static final String TAG = "EccoloAggiorna";
    private static final long MAX_APK = 150L * 1024 * 1024;
    private final ExecutorService coda = Executors.newSingleThreadExecutor();

    private static class Errore extends Exception { Errore(String codice) { super(codice); } }

    private File cartella() { return new File(getContext().getFilesDir(), "aggiornamento"); }
    private File apk() { return new File(cartella(), "nuova.apk"); }

    @Override
    protected void handleOnDestroy() { coda.shutdownNow(); }

    /** {pronta:'1.29'|'' , permesso:true|false} */
    @PluginMethod
    public void stato(PluginCall call) { coda.execute(() -> call.resolve(descrivi())); }

    private JSObject descrivi() {
        JSObject o = new JSObject();
        String v = "";
        try { if (apk().isFile()) v = verifica(apk()); } catch (Errore e) { apk().delete(); }
        o.put("pronta", v);
        o.put("permesso", puoInstallare());
        return o;
    }

    private boolean puoInstallare() {
        return Build.VERSION.SDK_INT < 26 || getContext().getPackageManager().canRequestPackageInstalls();
    }

    /** cerca una versione nuova e la scarica. {dati:true} = anche con una connessione a consumo */
    @PluginMethod
    public void controlla(PluginCall call) {
        boolean anche = Boolean.TRUE.equals(call.getBoolean("dati", false));
        coda.execute(() -> {
            try {
                cerca(anche);
                call.resolve(descrivi());
            } catch (Errore e) {
                call.reject(e.getMessage(), e.getMessage());
            } catch (Exception e) {
                Log.i(TAG, "controllo non riuscito: " + e);
                call.reject("rete", "rete");
            }
        });
    }

    private void cerca(boolean anche) throws Exception {
        String repo = getContext().getString(R.string.repo_aggiornamenti);
        if (repo.isEmpty()) throw new Errore("rete");
        JSONObject r = new JSONObject(testo("https://api.github.com/repos/" + repo + "/releases/latest"));
        int[] nuova = numeri(r.getString("tag_name"));
        if (confronta(nuova, numeri(installata().versionName)) <= 0) { apk().delete(); return; }
        try {
            if (apk().isFile() && confronta(numeri(verifica(apk())), nuova) >= 0) return; // già scaricata
        } catch (Errore e) { apk().delete(); }

        // una release sbagliata (firma o numero) si scarta una volta sola: niente 20 MB ogni sei ore
        SharedPreferences pref = getContext().getSharedPreferences("aggiorna", Context.MODE_PRIVATE);
        JSONArray a = r.getJSONArray("assets");
        String base = "https://github.com/" + repo + "/releases/download/";
        for (int i = 0; i < a.length(); i++) {
            JSONObject f = a.getJSONObject(i);
            String url = f.getString("browser_download_url");
            if (!f.getString("name").matches("ECCOLO-[0-9.]+\\.apk")) continue;
            if (!url.toLowerCase(Locale.ROOT).startsWith(base.toLowerCase(Locale.ROOT))) throw new Errore("verifica");
            long size = f.getLong("size");
            if (size <= 0 || size > MAX_APK) throw new Errore("verifica");
            if (!anche && aConsumo()) return; // da sola scarica solo con il Wi-Fi
            String chiave = r.getString("tag_name") + "|" + size + "|" + f.optString("digest", "");
            if (!anche && chiave.equals(pref.getString("scarto", ""))) return;
            try {
                scarica(url, size, f.optString("digest", ""), nuova);
                pref.edit().remove("scarto").apply();
            } catch (Errore e) {
                if (!"spazio".equals(e.getMessage()) && !"rete".equals(e.getMessage())) pref.edit().putString("scarto", chiave).apply();
                throw e;
            }
            return;
        }
        throw new Errore("attesa"); // versione nuova annunciata, ma l'APK non c'è ancora
    }

    private boolean aConsumo() {
        ConnectivityManager c = (ConnectivityManager) getContext().getSystemService(Context.CONNECTIVITY_SERVICE);
        return c == null || c.isActiveNetworkMetered();
    }

    private static HttpURLConnection apri(String url) throws IOException, Errore {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setUseCaches(false);
        c.setRequestProperty("User-Agent", "ECCOLO");
        if (c.getResponseCode() != 200) { c.disconnect(); throw new Errore("rete"); }
        return c;
    }

    private static String testo(String url) throws IOException, Errore {
        HttpURLConnection c = apri(url);
        try (InputStream in = c.getInputStream()) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            for (int r; (r = in.read(b)) > 0; ) {
                o.write(b, 0, r);
                if (o.size() > 2 * 1024 * 1024) throw new Errore("verifica");
            }
            return o.toString("UTF-8");
        } finally { c.disconnect(); }
    }

    private void scarica(String url, long size, String digest, int[] nuova) throws Exception {
        File dir = cartella(), t = new File(dir, "scarico.tmp");
        if (!dir.isDirectory() && !dir.mkdirs()) throw new Errore("spazio");
        if (dir.getUsableSpace() < size * 3) throw new Errore("spazio");
        MessageDigest sha = MessageDigest.getInstance("SHA-256");
        HttpURLConnection c = apri(url);
        long tot = 0;
        try (InputStream in = c.getInputStream(); FileOutputStream o = new FileOutputStream(t)) {
            byte[] b = new byte[65536];
            int pct = -1;
            for (int r; (r = in.read(b)) > 0; ) {
                tot += r;
                if (tot > size) throw new Errore("verifica");
                o.write(b, 0, r);
                sha.update(b, 0, r);
                int p = (int) (tot * 100 / size);
                if (p != pct) { pct = p; notifyListeners("scarico", new JSObject().put("pct", p)); }
            }
            o.getFD().sync();
        } catch (Exception e) { t.delete(); throw e; } finally { c.disconnect(); }
        if (tot != size) { t.delete(); throw new Errore("rete"); } // scaricamento interrotto
        boolean ok = (!digest.startsWith("sha256:") || digest.substring(7).equalsIgnoreCase(hex(sha.digest())));
        try {
            if (!ok) throw new Errore("verifica");
            if (confronta(numeri(verifica(t)), nuova) != 0) throw new Errore("verifica");
            if (!t.renameTo(apk())) throw new Errore("spazio");
        } catch (Errore e) { t.delete(); throw e; }
    }

    /** restituisce la versione dell'APK, oppure un errore se non è un aggiornamento autentico di questa app */
    private String verifica(File f) throws Errore {
        PackageManager pm = getContext().getPackageManager();
        PackageInfo n = pm.getPackageArchiveInfo(f.getPath(), opzioniFirma());
        PackageInfo io = installata();
        if (n == null || !getContext().getPackageName().equals(n.packageName)) throw new Errore("verifica");
        if (PackageInfoCompat.getLongVersionCode(n) <= PackageInfoCompat.getLongVersionCode(io)) throw new Errore("vecchia");
        Set<String> a = firme(n), b = firme(io);
        if (a.isEmpty() || !a.equals(b)) throw new Errore("verifica");
        return n.versionName;
    }

    @SuppressWarnings("deprecation")
    private static int opzioniFirma() {
        return PackageManager.GET_SIGNATURES | (Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : 0);
    }

    private PackageInfo installata() throws Errore {
        try { return getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), opzioniFirma()); }
        catch (PackageManager.NameNotFoundException e) { throw new Errore("verifica"); }
    }

    @SuppressWarnings("deprecation")
    private static Set<String> firme(PackageInfo p) throws Errore {
        Signature[] s = null;
        if (Build.VERSION.SDK_INT >= 28 && p.signingInfo != null) s = p.signingInfo.getApkContentsSigners();
        if (s == null || s.length == 0) s = p.signatures;
        Set<String> r = new HashSet<>();
        try {
            if (s != null) for (Signature x : s) r.add(hex(MessageDigest.getInstance("SHA-256").digest(x.toByteArray())));
        } catch (java.security.NoSuchAlgorithmException e) { throw new Errore("verifica"); }
        return r;
    }

    private static String hex(byte[] b) {
        StringBuilder s = new StringBuilder();
        for (byte x : b) s.append(String.format(Locale.ROOT, "%02x", x));
        return s.toString();
    }

    /** "v1.28" o "1.28.1" in numeri; un nome strano è un errore */
    private static int[] numeri(String v) throws Errore {
        if (v == null || !v.matches("v?\\d{1,4}(\\.\\d{1,4}){1,3}")) throw new Errore("verifica");
        String[] p = v.replace("v", "").split("\\.");
        int[] r = new int[4];
        for (int i = 0; i < p.length; i++) r[i] = Integer.parseInt(p[i]);
        return r;
    }

    private static int confronta(int[] a, int[] b) {
        for (int i = 0; i < 4; i++) if (a[i] != b[i]) return Integer.compare(a[i], b[i]);
        return 0;
    }

    /** apre la pagina di Android dove si consente a ECCOLO di installare i suoi aggiornamenti (una volta sola) */
    @PluginMethod
    public void permesso(PluginCall call) {
        if (Build.VERSION.SDK_INT < 26 || puoInstallare()) { call.resolve(); return; }
        if (fissata()) { call.reject("fissata", "fissata"); return; }
        try {
            getActivity().startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + getContext().getPackageName())));
            call.resolve();
        } catch (Exception e) { call.reject("installa", "installa"); }
    }

    private boolean fissata() {
        ActivityManager m = (ActivityManager) getContext().getSystemService(Context.ACTIVITY_SERVICE);
        return m != null && m.getLockTaskModeState() != ActivityManager.LOCK_TASK_MODE_NONE;
    }

    /** installa la versione già scaricata e verificata. Da Android 12 senza altre conferme; prima Android chiede «Aggiorna» */
    @PluginMethod
    public void installa(PluginCall call) {
        coda.execute(() -> {
            try {
                if (fissata()) throw new Errore("fissata");
                if (!puoInstallare()) throw new Errore("permesso");
                if (!apk().isFile()) throw new Errore("verifica");
                verifica(apk());
                PackageInstaller pi = getContext().getPackageManager().getPackageInstaller();
                abbandona();
                PackageInstaller.SessionParams sp = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                sp.setAppPackageName(getContext().getPackageName());
                if (Build.VERSION.SDK_INT >= 31) sp.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
                int id = pi.createSession(sp);
                boolean partita = false;
                try (PackageInstaller.Session s = pi.openSession(id)) {
                    try (InputStream in = new FileInputStream(apk()); OutputStream o = s.openWrite("eccolo", 0, apk().length())) {
                        byte[] b = new byte[65536];
                        for (int r; (r = in.read(b)) > 0; ) o.write(b, 0, r);
                        s.fsync(o);
                    }
                    Intent i = new Intent(getContext(), EsitoReceiver.class);
                    int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                    s.commit(PendingIntent.getBroadcast(getContext(), 28, i, fl).getIntentSender());
                    partita = true;
                } finally { if (!partita) abbandona(); }
                call.resolve();
            } catch (Errore e) {
                call.reject(e.getMessage(), e.getMessage());
            } catch (Exception e) {
                Log.w(TAG, "installazione non riuscita", e);
                call.reject("installa", "installa");
            }
        });
    }

    /** risposta di Android, arrivata da EsitoReceiver (privato: le altre app non possono mandarla) */
    private static WeakReference<AggiornaPlugin> attivo = new WeakReference<>(null);
    private Intent conferma;

    @Override
    public void load() { attivo = new WeakReference<>(this); }

    static void esito(Intent i) {
        AggiornaPlugin p = attivo.get();
        if (p == null) return;
        int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (st == PackageInstaller.STATUS_SUCCESS) return;
        JSObject o = new JSObject();
        if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            p.conferma = intentConferma(i);
            o.put("conferma", p.conferma != null);
        }
        if (st != PackageInstaller.STATUS_PENDING_USER_ACTION || p.conferma == null)
            o.put("errore", st == PackageInstaller.STATUS_FAILURE_ABORTED ? "annullato" : st == PackageInstaller.STATUS_FAILURE_STORAGE ? "spazio" : "installa");
        p.notifyListeners("esito", o);
    }

    @SuppressWarnings("deprecation")
    private static Intent intentConferma(Intent i) { return i.getParcelableExtra(Intent.EXTRA_INTENT); }

    /** mostra la conferma di Android: la chiede la pagina, e solo se è aperta l'area del negozio */
    @PluginMethod
    public void conferma(PluginCall call) {
        Intent c = conferma;
        conferma = null;
        try {
            if (c == null) throw new IllegalStateException("nessuna conferma in attesa");
            getActivity().startActivity(c);
            call.resolve();
        } catch (Exception e) { Log.w(TAG, "conferma non aperta", e); call.reject("installa", "installa"); }
    }

    /** lascia perdere un'installazione cominciata e mai confermata; la versione scaricata resta pronta */
    @PluginMethod
    public void annulla(PluginCall call) { conferma = null; coda.execute(() -> { abbandona(); call.resolve(); }); }

    private void abbandona() {
        PackageInstaller pi = getContext().getPackageManager().getPackageInstaller();
        for (PackageInstaller.SessionInfo x : pi.getMySessions()) {
            try { pi.abandonSession(x.getSessionId()); } catch (Exception e) { Log.i(TAG, "sessione gia' chiusa"); }
        }
    }
}
