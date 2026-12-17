# La Líder iPhone app: App Store upload guide

For the station's music producer, to upload La Líder 93.5 FM to the App Store under his Apple Developer account.
The iPhone version is built from the same code as the Android app on Google Play.

| Item | Value |
| --- | --- |
| App name on the phone | La Líder 93.5 |
| Version | 2.0.0, build 200 |
| Bundle ID | com.app.lalider in the project. Change it to the existing La Líder iPhone app ID if it differs (step 4). |
| Devices | iPhone only, portrait, iOS 15 or newer |
| Icon | La Líder logo on white |

What it does: plays the live stream in the background and with the screen locked, shows play and pause on the lock screen, in Control Center and on headphones, retries if the signal drops, pauses for phone calls, sends giveaway entries to the station Google Sheet and audio greetings to the station Drive folder.

## Upload steps

Needs a Mac with the newest Xcode, Node.js 22 or newer, and the Apple Developer account signed in to Xcode (Xcode, Settings, Accounts).

1. Get the code and prepare the iPhone project:
   ```
   git clone https://github.com/mercedes-93-5fm/La-lider-app.git
   cd La-lider-app
   npm ci
   npx cap sync ios
   npx cap open ios
   ```
2. In Xcode, wait until the Capacitor package finishes loading at the left.
3. Click App in the left list, then the App target, then Signing & Capabilities. Turn on Automatically manage signing and pick your team.
4. Set the Bundle Identifier. If La Líder already has an iPhone app under your account, use its ID (App Store Connect, Apps, La Líder, App Information, Bundle ID). Otherwise keep com.app.lalider.
5. On the General tab, check Version 2.0.0 and Build 200. The version must be higher than the one on the App Store now.
6. Try it on an iPhone first: plug it in, pick it at the top and press Run. Check that the radio keeps playing with the screen locked, the lock screen shows play and pause, and a giveaway entry and a greeting go through.
7. Pick Any iOS Device (arm64), then Product, Archive. In the Organizer choose Distribute App, App Store Connect, Upload.
8. In App Store Connect, open the existing La Líder app and add version 2.0.0 with the plus button. With no app yet, create one with New App, primary language Spanish (Mexico) and the bundle ID from step 4.
9. Fill in the listing, screenshots and App Privacy below. When the build finishes processing, select it under Build.
10. Optional: send a TestFlight invite to the station so the App Store build can be tried before review.
11. Press Add for Review, then Submit to App Review.

Export compliance is already answered inside the app (standard https only).

## Screenshots

Five 6.9 inch screenshots (1320 x 2868) are in the `ios-capturas` branch, folder `capturas`. Every iPhone build on GitHub makes new ones. Order: 01-envivo, 02-programacion, 03-comunidad, 04-concurso, 05-mas.

## Listing (Spanish)

- Name: La Líder 93.5 FM
- Subtitle: Radio en español de Knoxville
- Keywords: radio,latina,español,Knoxville,Tennessee,regional mexicano,música,WKZX,emisora,en vivo,hispana,93.5
- Category: Music, second category News
- Support and marketing URL: https://www.laliderwkzx.com
- Privacy Policy URL: https://www.laliderwkzx.com/privacy-policy
- Copyright: 2026 LA LIDER LLC
- Promotional text: La única radio en español de Knoxville y el Este de Tennessee, en vivo las 24 horas, con concursos, noticias y saludos a la cabina.

Description:

La Líder 93.5 FM (WKZX) es la única estación de radio en español que sirve a Knoxville, Lenoir City y todo el Este de Tennessee. Música, entretenimiento e información para nuestra comunidad hispana y sus familias, las 24 horas del día, ahora en tu teléfono.

Escucha en vivo las 24 horas, con la pantalla apagada o mientras usas otras apps. Controla la radio desde la pantalla de bloqueo o tus audífonos.

En la app encuentras:
- Radio en vivo con un toque, y un modo de ahorro de datos.
- La canción que está sonando y las que acaban de sonar.
- La programación completa, con los horarios de cada programa.
- Noticias locales de Knoxville y noticias de la música latina, al día.
- Concursos y sorteos de La Líder, para participar desde la app.
- Saludos en audio: graba tu saludo y mándalo a la cabina.
- Llama al estudio o a ventas con un toque, y síguenos en Facebook.

Escúchanos en el 93.5 FM, en laliderfm.com y ahora en la app de La Líder.

Apple no patrocina ni participa en los concursos de La Líder.

Age rating: None for every question. The giveaways are free, with no purchase and no gambling.

## App Privacy

- Data collected: Yes. Tracking: No. No ads, analytics, sign-in or location.
- Contact Info, Name, Email Address and Phone Number: App Functionality and Developer Advertising or Marketing, linked to the person, not tracking. They come only from the giveaway form; marketing covers the optional box for La Líder notices.
- User Content, Audio Data: App Functionality, not linked, not tracking. Only from a greeting the listener records and sends.

Notes for the reviewer: La Líder 93.5 FM is the live stream of radio station WKZX in Knoxville, Tennessee. No sign-in is needed. Tap play on the En Vivo tab; the stream keeps playing in the background, which is why the app uses the audio background mode. The microphone is used only when the listener records a greeting for the studio on the Comunidad tab. Giveaways are free, need no purchase, and show their official rules in the app; Apple is not a sponsor.
