package ca.arturoproject.scaffaleparlante;

import android.util.Log;
import android.webkit.JavascriptInterface;
import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicReference;
import java.util.zip.CRC32;

/**
 * v1.28: seconda copia dei dati, in file separati dall'archivio della pagina.
 * Due file scritti a turno: se il tablet si spegne mentre ne scrive uno, l'altro resta intero.
 * Prima riga: numero di salvataggio e controllo CRC32; poi i dati. I file stanno nella memoria privata dell'app.
 */
@CapacitorPlugin(name = "Copia")
public class CopiaPlugin extends Plugin {
    private static final int MAX = 64 * 1024 * 1024;
    private final ExecutorService coda = Executors.newSingleThreadExecutor();
    private final AtomicReference<Dati> ultimo = new AtomicReference<>();
    private int prossimo = 0;
    private volatile long massimo = 0;

    private static final class Dati {
        final long n; final String json;
        Dati(long n, String json) { this.n = n; this.json = json; }
    }

    @Override
    public void load() {
        // le interfacce vanno aggiunte prima che la pagina si carichi: qui succede
        getBridge().getWebView().addJavascriptInterface(new Ponte(), "EccoloCopia");
    }

    private File file(int i) { return new File(getContext().getFilesDir(), "copia-" + i + ".txt"); }

    private static long crc(byte[] b) { CRC32 c = new CRC32(); c.update(b); return c.getValue(); }

    private static Dati leggiFile(File f) {
        if (!f.isFile() || f.length() > MAX) return null;
        try (FileInputStream in = new FileInputStream(f)) {
            ByteArrayOutputStream o = new ByteArrayOutputStream((int) f.length());
            byte[] buf = new byte[65536];
            for (int r; (r = in.read(buf)) > 0; ) o.write(buf, 0, r);
            String s = o.toString("UTF-8");
            int a = s.indexOf('\n');
            if (a < 3) return null;
            String[] h = s.substring(0, a).split(" ");
            String json = s.substring(a + 1);
            if (h.length != 2 || Long.parseLong(h[1]) != crc(json.getBytes(StandardCharsets.UTF_8))) return null;
            return new Dati(Long.parseLong(h[0]), json);
        } catch (IOException | NumberFormatException e) {
            return null;
        }
    }

    /** un errore passeggero del disco non deve far sembrare che la copia non ci sia */
    private static Dati riprova(File f) {
        Dati d = leggiFile(f);
        for (int i = 0; d == null && i < 2 && f.length() > 0; i++) { android.os.SystemClock.sleep(60); d = leggiFile(f); }
        return d;
    }

    /** il numero di salvataggio scritto in testa, anche se il resto del file è rovinato */
    private static long numeroDi(File f) {
        try (FileInputStream in = new FileInputStream(f)) {
            long n = 0;
            for (int i = 0, c; i < 15 && (c = in.read()) >= '0' && c <= '9'; i++) n = n * 10 + (c - '0');
            return n;
        } catch (IOException e) { return 0; }
    }

    private void scriviFile(Dati d) {
        File f = file(prossimo), t = new File(f.getPath() + ".tmp");
        try (FileOutputStream o = new FileOutputStream(t)) {
            byte[] b = d.json.getBytes(StandardCharsets.UTF_8);
            o.write((d.n + " " + crc(b) + "\n").getBytes(StandardCharsets.UTF_8));
            o.write(b);
            o.flush();
            o.getFD().sync();
        } catch (IOException e) {
            Log.w("EccoloCopia", "seconda copia non scritta", e);
            return;
        }
        if (t.renameTo(f)) prossimo = 1 - prossimo;
        else Log.w("EccoloCopia", "seconda copia non rinominata");
    }

    private final class Ponte {
        /** la copia valida più recente, o "" */
        @JavascriptInterface
        public String leggi() {
            try {
                return coda.submit(() -> {
                    for (int i = 0; i < 2; i++) massimo = Math.max(massimo, numeroDi(file(i)));
                    Dati a = riprova(file(0)), b = riprova(file(1));
                    boolean primo = a != null && (b == null || a.n >= b.n);
                    Dati m = primo ? a : b;
                    prossimo = primo ? 1 : 0; // non si riscrive mai sopra la copia migliore
                    return m == null ? "" : m.json;
                }).get();
            } catch (Exception e) {
                return "";
            }
        }

        /** il numero più alto mai visto: i nuovi salvataggi partono da lì, così una copia vecchia non vince mai */
        @JavascriptInterface
        public double numero() { return massimo; }

        /** salva in sottofondo; se arrivano più salvataggi insieme scrive solo l'ultimo */
        @JavascriptInterface
        public void scrivi(double n, String json) {
            if (json == null || json.length() > MAX / 4 || !(n >= 0)) return;
            ultimo.set(new Dati((long) n, json));
            coda.execute(() -> { Dati d = ultimo.getAndSet(null); if (d != null) scriviFile(d); });
        }
    }
}
