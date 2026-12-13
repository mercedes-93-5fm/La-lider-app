# La Líder 93.5 app · what works, what's next

Written for the station, not for programmers. Every setting mentioned here lives in
`www/config.js`.

## How the app is built

The app is your Claude design turned into real app pages (`www/`), placed inside a
standard Android shell called **Capacitor**. Changing a word or a color means editing
a web page, not Android code. The same pages can later become the iPhone app.

## What works now

- All four tabs from the design: En Vivo, Programación, Comunidad, Más, plus the raffle
  screen, the car screen and the greeting recorder.
- **Live stream** plays La Líder from Radio.co (see part 1).
- Show of the hour changes by itself from the weekly schedule.
- **Call buttons** really dial the studio (865) 986-9850 and sales (865) 455-2267.
- **Facebook and website links** open for real.
- **Greeting recorder** really records up to 30 seconds and lets the listener hear it back.
- Settings switches and schedule reminders are remembered on the phone.
- The Christmas look turns off with one setting (`CHRISTMAS: false`).
- GitHub builds a test version of the Android app (.apk) on every change.

## Still to finish (marked in the app where it's still a demo)

### 1. Live stream
- The play button uses La Líder's Radio.co links: the standard 128 kbps stream, or the
  32 kbps mobile stream when the listener turns on **Ahorro de datos** in Más > Ajustes.
- **In the phone app the sound plays in a native Android player** (the `RadioService`
  in `android/app/src/main/java/com/app/lalider/`). It keeps playing with the screen
  off or other apps open, shows controls in the notification and lock screen, pauses
  when headphones are unplugged, and reconnects by itself up to 5 times if the signal
  drops. (The first test version used a web player, which Android stopped after a
  while; that's what Mercedes saw on Dec 12.)
- **Android Auto:** the same player lists "La Líder 93.5 FM" on the car screen. The
  car draws that screen itself, with the station logo and a play button. A test
  version installed from GitHub only shows in the car after turning on "Unknown
  sources" in Android Auto's developer settings; the Google Play version shows normally.
- **"Sonando ahora" and "Ya sonó"** read the song titles from Radio.co's public station
  status. If that ever fails, the app shows the program name instead.
- The broadcaster connection details (the password the studio uses to send audio to
  Radio.co) are never needed in the app.

### 2. Christmas raffle entries
- **Needs from you:** where entries should land. Suggested free option: a Google Sheet
  you can open any time. Setup steps are at the top of `docs/google-apps-script.gs`.
- **Then:** put the web app link into `RAFFLE_ENDPOINT`. Each entry arrives as a row:
  time, name, phone, email. There is no keyword. Each phone can enter up to 3 times a
  day.
- **Before it goes live:** fill in the prize, dates and how to enter (the brackets in
  the app), and have the official rules reviewed by a lawyer. Google Play has its own
  rules for contests; the app already says Google and Apple don't sponsor it.

### 3. Audio greetings
- **Needs from you:** the same Google Sheet setup (one link does both), plus a Google
  Drive folder for the recordings.
- **Then:** put the link into `GREETINGS_ENDPOINT`. Each greeting appears in the
  Drive folder, ready for Ally to play on air.
- The app asks the listener for microphone permission the first time.

### 4. Notifications, show reminders and "Despiértate con La Líder"
- Need a free Firebase account (Google's notification service), connected to the app.
  This comes after the stream works. Until then the bells and switches save the
  listener's choice but send nothing.

### 5. Local news, events and sponsor spaces
- **Music news works:** "Noticias de la música" shows the latest 5 Latin music headlines
  in Spanish from Telemundo 51's music feed, with pictures, refreshed the same way. To
  switch sources, change `MUSIC_NEWS_FEED_URL` in `www/config.js`.
- **Local news works:** the app shows the latest 5 headlines from WATE 6 Knoxville's
  news feed, with their pictures, and refreshes them by itself (every 15 minutes and
  each time the app is opened). Tapping a headline opens the full story. To switch
  outlets, change `NEWS_FEED_URL` in `www/config.js`. The headlines are in English,
  because that's how WATE publishes them.
- Events and the sponsor space are still placeholders with [brackets].

### 6. Putting it on Google Play as the update
To replace the current La Líder app (and keep its users and reviews), the new build
must match it in two ways:
- **Package name:** done. The project uses the current app's ID, `com.app.lalider`
  ("La Líder 93.5"), so the real build replaces it as an update. Test builds add
  `.prueba` to the ID and show the name "La Líder (prueba)", so they install next to
  the current app on a phone instead of clashing with it.
- **Upload key:** the private signing key the current app was uploaded with. The
  app is protected by Play App Signing, so Google holds the main key and only the
  upload key is needed. Ask the
  producer, or whoever built the current app, for the key file and its passwords.
  If nobody has it, the account owner can ask Google for a new upload key in Play
  Console (Test and release > App integrity), which takes a few days.
- **Version number:** `versionCode` must be higher than the current app's
  (Play Console > App bundle explorer shows it). The project starts at 200.

Nothing is uploaded to Google Play or the App Store without your yes.

### 7. iPhone
Your Apple developer enrollment is in progress. Once it's approved, the same pages
become the iPhone app with `npx cap add ios`, built on a Mac or a cloud Mac service.

## Images
All the station's pictures are in `www/assets/`: the main logo, the round logo (also
the app's phone icon), the heart, and the two Christmas photos (red berries for the
live card, pine tree with lights for the raffle card). The launch screen shows the
main logo on white. To turn off the Christmas look after the season, set
`CHRISTMAS: false` in `www/config.js`.
