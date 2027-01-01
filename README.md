# ECCOLO – lo scaffale parlante

[**Scarica l'ultima versione (APK)**](https://github.com/arturolintelligenzadelfuturo-hub/Eccolo--Lo-scaffale-Parlante/releases/latest) · [Sostieni il progetto con una donazione](https://www.paypal.com/paypalme/ArturoDelFuturo) · [**Sito web: Arturo Project Studio**](https://arturoprojectstudio.com)

App Android gratuita per tabaccherie, edicole e altri negozi che fanno da punto di ritiro pacchi.
Il cliente dice il suo nome e il tablet gli dice, a voce e sullo schermo, in quale casella trova il pacco.

- **Pubblico**: il cliente cerca da solo il suo pacco, a voce o scrivendo il nome.
- **Banco (ECCOLO Dual)**: il negoziante dice il nome e serve più clienti di seguito.
- **Telefono e tablet insieme**: si scambiano i dati via Bluetooth e Wi-Fi diretto, senza internet.
- **Dati nel negozio**: nomi e pacchi restano sui dispositivi del negozio. Seconda copia automatica e backup in CSV.
- **Si aggiorna da sola**: cerca e scarica le nuove versioni da questa pagina; il negozio tocca «Aggiorna ora». È l'unico uso di internet (si può spegnere) e l'app può contattare solo GitHub.
- Italiano e inglese. Niente pubblicità, account, abbonamenti o acquisti.

## Installare
1. Dal tablet o telefono Android (7 o successivo) scarica `ECCOLO-….apk` dall'[ultima versione](https://github.com/arturolintelligenzadelfuturo-hub/Eccolo--Lo-scaffale-Parlante/releases/latest) e aprilo. Android chiede di consentire l'installazione.
2. Apri ECCOLO. Il PIN iniziale del negozio è 1234: cambialo subito in Impostazioni.

Impronta SHA-256 del certificato di firma: `2fb8149fe1d4b0da243eab707bd62117212bf39c2667bbf6ba0eacdb3ce91e84`

Il riconoscimento vocale lo fa il servizio di Android: senza il pacchetto della lingua offline può usare i server di Google.

## Compilare
Servono Node.js 22, JDK 21 e Android SDK 36.

```bash
cd scaffale-android && npm ci && cd ..
strumenti/pacchetti.sh
```

Esce un APK. Senza `scaffale-android/android/keystore.properties` non è firmato: ognuno usa la propria chiave,
con i campi `storeFile`, `storePassword`, `keyAlias`, `keyPassword`. Quel file non va mai pubblicato.

- `app/`: l'app (HTML, CSS, JavaScript, senza framework)
- `app/progetto.js`: l'unico punto per donazioni, licenza e pagina del codice
- `scaffale-android/`: il progetto Android (Capacitor) e il collegamento tra dispositivi (`SyncPlugin.java`)
- `prove/`: test automatici con Playwright

Chi pubblica una versione modificata cambi `repo_aggiornamenti` in `scaffale-android/android/app/build.gradle`, `app/progetto.js`, nome e logo.

## English
[**Download the latest version (APK)**](https://github.com/arturolintelligenzadelfuturo-hub/Eccolo--Lo-scaffale-Parlante/releases/latest) · [Support the project with a donation](https://www.paypal.com/paypalme/ArturoDelFuturo) · [**Website: Arturo Project Studio**](https://arturoprojectstudio.com)

ECCOLO is a free Android app for shops that act as parcel pickup points: customers say their name and the tablet tells them
which shelf slot holds their parcel. Shop data stays on the shop's devices; the internet is used only to fetch updates from this page
(you can turn that off). Italian and English. Download the APK from the latest release, or build it with the commands above.
Licence: GPLv3 with an additional permission for two proprietary Google libraries, see [PERMESSO-AGGIUNTIVO.md](PERMESSO-AGGIUNTIVO.md).

## Licenza e marchi
GNU GPL versione 3 ([LICENSE](LICENSE)), con un [permesso aggiuntivo](PERMESSO-AGGIUNTIVO.md) per le due librerie proprietarie di Google.

Il nome ECCOLO e i loghi di ECCOLO e di Arturo Project Studio non fanno parte della licenza del codice: se pubblichi una versione
modificata, usa un altro nome e un altro logo. Le librerie di terzi sono elencate in [TERZE-PARTI.md](TERZE-PARTI.md).

## Contatti
Arturo Project Studio – https://arturoprojectstudio.com – info@arturoprojectstudio.com
