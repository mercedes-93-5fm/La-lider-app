# La Líder 93.5 FM · app móvil

App for La Líder 93.5 FM (WKZX), Knoxville, Tennessee. Built from the "Demo de la nueva
app" design.

- **Plan, status and what's still needed:** [docs/PLAN.md](docs/PLAN.md)
- **Everyday settings** (stream link, raffle, greetings, phone numbers, Christmas look):
  [www/config.js](www/config.js)
- **Test Android app:** open the **Actions** tab, pick the latest
  "Build Android test app" run, and download `la-lider-prueba-apk` under Artifacts.
  On an Android phone, unzip it and open `app-debug.apk` (the phone asks to allow
  installs from this source).

## Folders

| Folder | What it is |
|---|---|
| `www/` | The app's pages, look and behavior (from the design) |
| `www/assets/` | Logos and photos (stand-ins until the real files are added) |
| `android/` | The Android shell (Capacitor). Rarely needs changes. |
| `docs/` | Plan, and the free Google Sheet receiver for raffle and greetings |

## For a developer

```
npm ci
npx cap sync android
npx cap open android   # opens Android Studio
```

Preview the pages in a browser: `npx serve www`.
Capacitor 8, Node 22+, Java 21.
