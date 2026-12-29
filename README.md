# Top 5 Ivós — iPhone / iOS telepítési útmutató (PWA WebApp)

Ez a mappa az Androidos **Top 5 Ivós v3.1.0** teljes, önálló iPhone-os másolata (**130 objektív rangsor**: 105 általános + 25 18+). Az Android projekt (`top5-ivos-jatek/`) érintetlen maradt.

## Miért webalkalmazás (PWA)?
- **Ingyenes**, nincs szükség Macre, Xcode-ra vagy Apple fejlesztői fiókra.
- **Nem jár le 7 nap után** (ellentétben a Sideloadly / AltStore `.ipa` telepítéssel).
- A **Főképernyőre** téve teljes képernyőn, saját ikonnal fut, és **internet nélkül (offline)** is működik a Service Worker gyorsítótárának köszönhetően.
- Külön iPhone-optimalizálások: *notch / Dynamic Island / home indicator* safe-area margók, `16px` inputok (nincs auto-zoom gépeléskor), Screen Wake Lock (ébren tartja a kijelzőt iOS 16.4+-on), teljes szegélyű (`full-bleed`) iOS ikonok.

## Leggyorsabb telepítés (~1 perc)
1. Nyisd meg a **https://app.netlify.com/drop** oldalt (számítógépen vagy telefonon).
2. Húzd rá (vagy töltsd fel) a **`Top5-Ivos-iOS-WebApp.zip`** fájlt (vagy magát a `top5-ivos-ios` mappát — a `index.html` legyen a gyökérben).
   - *Ingyenes fiókba mentve a kapott HTTPS link végleges marad.*
3. Nyisd meg a kapott HTTPS linket az iPhone-odon **Safari** böngészőben.
4. Koppints alul a **Megosztás** ikonra (`□↑`).
5. Válaszd a **Főképernyőre adás** pontot → jobb felül **Hozzáadás**.
6. Nyisd meg a főképernyőről — ezután már repülőgép módban / internet nélkül is megy!

## Alternatíva: GitHub Pages
1. Hozz létre egy új repót GitHubon, töltsd fel a `top5-ivos-ios` tartalmát a gyökérbe (`index.html`, `styles.css`, `app.js`, `ios-pwa.js`, `questions.js`, `questions_18plus.js`, `manifest.webmanifest`, `sw.js`, `icons/`).
2. **Settings → Pages → Source: Deploy from a branch (`main` / root)**.
3. A kapott `https://<nev>.github.io/<repo>/` linket nyisd meg Safariban, majd **Megosztás → Főképernyőre adás**.

## Megjegyzés a rezgésről
Az iOS Safari nem engedélyezi webalkalmazásoknak a vibrálást (`navigator.vibrate`), de a hanghatások (Web Audio) és a vizuális animációk ugyanúgy működnek. A kijelző ébrentartása iOS 16.4+-on automatikusan működik.
