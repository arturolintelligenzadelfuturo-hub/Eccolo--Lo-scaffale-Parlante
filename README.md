# ECCOLO – lo scaffale parlante

[Italiano](#eccolo--lo-scaffale-parlante) · [English](#english) · [Français](#français)

[**Scarica l'ultima versione (APK)**](https://github.com/arturolintelligenzadelfuturo-hub/Eccolo--Lo-scaffale-Parlante/releases/latest) · [☕ Se vuoi, offrimi un caffè ristretto](https://www.paypal.com/paypalme/ArturoDelFuturo) · [**Sito web: Arturo Project Studio**](https://arturoprojectstudio.com)

App Android gratuita per tabaccherie, edicole e altri negozi che fanno da punto di ritiro pacchi.
Il cliente dice il suo nome e il tablet gli dice, a voce e sullo schermo, in quale casella trova il pacco.

<table>
<tr>
<td align="center"><img src="docs/schermate/it-1-nome.png" width="400" alt="Il cliente dice il suo nome"><br><sub>Il cliente dice il suo nome</sub></td>
<td align="center"><img src="docs/schermate/it-2-casella.png" width="400" alt="ECCOLO mostra la casella"><br><sub>ECCOLO gli dice e gli mostra la casella</sub></td>
</tr>
</table>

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

[**Download the latest version (APK)**](https://github.com/arturolintelligenzadelfuturo-hub/Eccolo--Lo-scaffale-Parlante/releases/latest) · [☕ If you like, buy me a ristretto](https://www.paypal.com/paypalme/ArturoDelFuturo) · [**Website: Arturo Project Studio**](https://arturoprojectstudio.com)

ECCOLO is a free Android app for tobacconists, newsagents and other shops that act as parcel pickup points.
Customers say their name and the tablet tells them, aloud and on screen, which shelf slot holds their parcel.

<table>
<tr>
<td align="center"><img src="docs/schermate/en-1-name.png" width="400" alt="The customer says their name"><br><sub>The customer says their name</sub></td>
<td align="center"><img src="docs/schermate/en-2-slot.png" width="400" alt="ECCOLO says and shows the slot"><br><sub>ECCOLO says and shows the slot</sub></td>
</tr>
</table>

- **Public**: customers find their own parcel, by voice or by typing their name.
- **Counter (ECCOLO Dual)**: the shopkeeper says the name and serves several customers in a row.
- **Phone and tablet together**: they exchange data over Bluetooth and Wi-Fi Direct, without internet.
- **Data stays in the shop**: names and parcels remain on the shop's devices. Automatic second copy and CSV backup.
- **Updates itself**: it finds and downloads new versions from this page; the shop taps "Update now". This is its only use of the internet (you can turn it off), and the app can contact only GitHub.
- Italian and English. No ads, accounts, subscriptions or purchases.

**Install:** on an Android tablet or phone (7 or later), download `ECCOLO-….apk` from the [latest version](https://github.com/arturolintelligenzadelfuturo-hub/Eccolo--Lo-scaffale-Parlante/releases/latest) and open it; Android asks you to allow the installation. The shop's initial PIN is 1234: change it right away in Settings.

Speech recognition is done by Android's own service: without the offline language pack it may use Google's servers.
To build the app, use the commands in the Italian section above.

Licence: GPLv3 with an additional permission for two proprietary Google libraries, see [PERMESSO-AGGIUNTIVO.md](PERMESSO-AGGIUNTIVO.md).
The ECCOLO name and logos are not covered by the code licence: a modified version needs another name and logo.

## Français

[**Télécharger la dernière version (APK)**](https://github.com/arturolintelligenzadelfuturo-hub/Eccolo--Lo-scaffale-Parlante/releases/latest) · [☕ Si vous voulez, offrez-moi un café ristretto](https://www.paypal.com/paypalme/ArturoDelFuturo) · [**Site web : Arturo Project Studio**](https://arturoprojectstudio.com)

ECCOLO est une application Android gratuite pour les bureaux de tabac, kiosques et autres commerces qui servent de point de retrait de colis.
Le client dit son nom et la tablette lui indique, à voix haute et à l'écran, dans quelle case se trouve son colis.
L'application est en italien et en anglais, pas encore en français.

- **Public** : le client trouve lui-même son colis, à la voix ou en tapant son nom.
- **Comptoir (ECCOLO Dual)** : le commerçant dit le nom et sert plusieurs clients à la suite.
- **Téléphone et tablette ensemble** : ils échangent les données par Bluetooth et Wi-Fi Direct, sans internet.
- **Les données restent dans le commerce** : les noms et les colis restent sur les appareils du commerce. Deuxième copie automatique et sauvegarde en CSV.
- **Mise à jour intégrée** : l'application cherche et télécharge les nouvelles versions depuis cette page ; le commerçant touche le bouton de mise à jour. C'est son seul usage d'internet (désactivable), et elle ne peut contacter que GitHub.
- Pas de publicité, de compte, d'abonnement ni d'achat.

**Installer :** sur une tablette ou un téléphone Android (7 ou plus récent), téléchargez `ECCOLO-….apk` depuis la [dernière version](https://github.com/arturolintelligenzadelfuturo-hub/Eccolo--Lo-scaffale-Parlante/releases/latest) et ouvrez-le ; Android demande d'autoriser l'installation. Le code PIN initial du commerce est 1234 : changez-le tout de suite dans les réglages.

La reconnaissance vocale est assurée par le service d'Android : sans le pack de langue hors ligne, il peut utiliser les serveurs de Google.

Licence : GPLv3 avec une permission supplémentaire pour deux bibliothèques propriétaires de Google, voir [PERMESSO-AGGIUNTIVO.md](PERMESSO-AGGIUNTIVO.md).
Le nom et les logos ECCOLO ne sont pas couverts par la licence du code : une version modifiée doit avoir un autre nom et un autre logo.

## Licenza e marchi
GNU GPL versione 3 ([LICENSE](LICENSE)), con un [permesso aggiuntivo](PERMESSO-AGGIUNTIVO.md) per le due librerie proprietarie di Google.

Il nome ECCOLO e i loghi di ECCOLO e di Arturo Project Studio non fanno parte della licenza del codice: se pubblichi una versione
modificata, usa un altro nome e un altro logo. Le librerie di terzi sono elencate in [TERZE-PARTI.md](TERZE-PARTI.md).

## Contatti
Arturo Project Studio – https://arturoprojectstudio.com – info@arturoprojectstudio.com
