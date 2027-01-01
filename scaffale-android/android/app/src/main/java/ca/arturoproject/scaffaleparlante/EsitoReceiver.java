package ca.arturoproject.scaffaleparlante;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.util.Log;

/** v1.28: esito dell'aggiornamento. Non è esportato: lo può chiamare solo Android con il PendingIntent di questa app. */
public class EsitoReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (st != PackageInstaller.STATUS_SUCCESS) { AggiornaPlugin.esito(i); return; }
        // aggiornata: si prova a riaprirla (Android recente può impedirlo, allora la riapre il negozio)
        try { c.startActivity(new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
        catch (Exception e) { Log.i("EccoloAggiorna", "da riaprire a mano"); }
    }
}
