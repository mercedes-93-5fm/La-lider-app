/*
 * =====================================================================
 *  AJUSTES DE LA APP  ·  APP SETTINGS
 *  This is the only file that needs changing for the everyday settings.
 *  Anything left empty ("") stays in DEMO mode and says so in the app.
 * =====================================================================
 */
window.LA_LIDER_CONFIG = {

  /* 1. LIVE STREAM ---------------------------------------------------
   * The station's live audio link (usually ends in .mp3, .aac, /stream
   * or /;). Must start with https:// for Android to play it.
   * EMPTY = DEMO: the play button only animates.
   * These are La Líder's Radio.co links (Listen Links page).          */
  STREAM_URL: "https://s5.radio.co/sd7364aa98/listen",      // Standard 128 kbps MP3
  LOW_DATA_STREAM_URL: "https://s5.radio.co/sd7364aa98/low", // Mobile 32 kbps MP3, used when
                                                             // the listener turns on "Ahorro de datos"

  /* "Sonando ahora" song titles, from Radio.co's public station status.
   * EMPTY = show the program name instead of the song.               */
  NOWPLAYING_URL: "https://public.radio.co/stations/sd7364aa98/status",

  /* 2. CHRISTMAS RAFFLE ENTRIES --------------------------------------
   * Where each entry is sent (name, phone, email, time). No keyword.
   * See docs/PLAN.md, part 2, for the free Google Sheets option.
   * EMPTY = DEMO: entries are only counted on the phone, sent nowhere. */
  RAFFLE_ENDPOINT: "https://script.google.com/macros/s/AKfycbzqzxp99pzDz3MkjKakR14eHPhxormQdIZNloPUH6YC1tKIRIs2IvBqj1Fu0SHYbD70KA/exec",

  MAX_ENTRIES_PER_DAY: 3,

  /* 3. AUDIO GREETINGS -----------------------------------------------
   * Where recorded greetings (up to 30 seconds) are uploaded.
   * EMPTY = DEMO: the phone records, but nothing is sent.             */
  GREETINGS_ENDPOINT: "https://script.google.com/macros/s/AKfycbzqzxp99pzDz3MkjKakR14eHPhxormQdIZNloPUH6YC1tKIRIs2IvBqj1Fu0SHYbD70KA/exec",
  GREETING_MAX_SECONDS: 30,

  /* 4. STATION DETAILS (shown in the app) ----------------------------*/
  STUDIO_PHONE: "(865) 986-9850",
  SALES_PHONE: "(865) 455-2267",
  WEBSITE: "https://www.laliderwkzx.com",
  FACEBOOK_MERCEDES: "https://www.facebook.com/WKZX93.5FM",
  FACEBOOK_STATION: "https://www.facebook.com/LaLiderWkzx/",

  /* 5. LOCAL NEWS ----------------------------------------------------
   * The app reads the latest headlines from this news feed (RSS) and
   * refreshes them by itself. To use another outlet, paste its feed link. */
  NEWS_FEED_URL: "https://www.wate.com/feed/",
  NEWS_SOURCE_NAME: "WATE 6 Knoxville",
  NEWS_COUNT: 5,

  /* Latin music news, in Spanish, shown under "Noticias de la música". */
  MUSIC_NEWS_FEED_URL: "https://www.telemundo51.com/tag/musica/feed/",
  MUSIC_NEWS_SOURCE_NAME: "Telemundo 51",
  MUSIC_NEWS_COUNT: 5,

  /* 6. GIVEAWAYS, SPONSORS, NOTICES AND EVENTS ------------------------
   * The app reads these from the station Google Sheet (tabs Sorteos,
   * Patrocinadores, Avisos, Ajustes) and the station calendar, through the
   * same Apps Script link. How to edit them: docs/CONTENIDO.md */
  CONTENT_URL: "https://script.google.com/macros/s/AKfycbzqzxp99pzDz3MkjKakR14eHPhxormQdIZNloPUH6YC1tKIRIs2IvBqj1Fu0SHYbD70KA/exec",

  /* 7. CHRISTMAS LOOK ------------------------------------------------
   * Used until the app first reads the Sheet. After that, the Ajustes row
   * "Look de Navidad" (Sí / No) decides. */
  CHRISTMAS: true
};
