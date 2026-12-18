/* La Líder 93.5 · lógica de la app
 * Based on the demo design. Everything marked DEMO only pretends until
 * the matching setting in config.js is filled in.
 */
(function () {
  var C = window.LA_LIDER_CONFIG || {};
  var APP_VERSION = "2.1.0";
  function appTag() { var c = window.Capacitor; return ((c && c.getPlatform && c.getPlatform()) || "web") + "-" + APP_VERSION; }
  if (window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === "ios") document.documentElement.classList.add("ios");
  var LIVE = !!C.STREAM_URL;
  var $ = function (id) { return document.getElementById(id); };

  // Tablets: fill the whole screen and draw everything bigger (the design is phone-sized).
  function fitScreen() {
    var m = Math.min(window.innerWidth, window.innerHeight);
    var z = m >= 800 ? 1.5 : m >= 600 ? 1.3 : 1;
    document.documentElement.style.setProperty("--z", z);
    document.body.classList.toggle("big", z > 1);
  }
  fitScreen();
  window.addEventListener("resize", fitScreen);

  var PLAY = '<svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>';
  var PAUSE = '<svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';

  /* DEMO: example songs, used only while there is no stream link.
     A real "now playing" needs song data from the studio (docs/PLAN.md part 1). */
  var SONGS = [["Te Contaron Mal", "Los Sementales de Nuevo León", "Regional mexicano"], ["Que Será de Mi Ex", "La Adictiva", "Banda"], ["Ella Baila Sola", "Eslabon Armado y Peso Pluma", "Regional mexicano"], ["un x100to", "Grupo Frontera y Bad Bunny", "Norteño"]];

  /* Weekly schedule, from the design. Hours are 24-hour clock, Knoxville time. */
  var SHOWS = [
    { s: 7, e: 10, name: "El Show de La Tremenda", host: "con Ally · en vivo y local", tag: "Local" },
    { s: 10, e: 12, name: "El Show del Terrible", host: "Show sindicado", tag: "Sindicado" },
    { s: 12, e: 14, name: "La mejor música en tu idioma", host: "Regional mexicano y tropical", tag: "Música" },
    { s: 14, e: 17, name: "Voces de La Líder", host: "con Mercedes Cuevas", tag: "Local" },
    { s: 17, e: 20, name: "Erazno y La Chocolata", host: "El show hispano #1 de la radio", tag: "Sindicado" },
    { s: 20, e: 24, name: "La Líder de noche", host: "Música toda la noche", tag: "Música" },
    { s: 0, e: 7, name: "La Líder de madrugada", host: "Música toda la noche", tag: "Música" }
  ];

  function fmt(h) { var ap = h >= 12 && h < 24 ? "PM" : "AM"; var x = h % 12; if (x === 0) x = 12; return x + " " + ap; }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem("ll_" + k)); localStorage.setItem("ll_" + k, JSON.stringify(v)); } catch (e) { return null; } }
  function telHref(p) { return "tel:+1" + String(p || "").replace(/\D/g, "").slice(-10); }

  var settings = store("settings") || { avisos_concursos: true, avisos_shows: true, despertador: false, ahorro_datos: false };
  var np = null; // live song data from Radio.co: {title, artist, art, history:[{title, artist}]}
  var st = { playing: false, loading: false, song: 0, secs: 0, liked: {}, bells: store("bells") || { 3: true, 4: true }, day: new Date().getDay(), entries: store("entries") || { d: "", n: 0 }, recent: [1, 2] };
  function current() { var h = new Date().getHours(); for (var i = 0; i < SHOWS.length; i++) if (h >= SHOWS[i].s && h < SHOWS[i].e) return SHOWS[i]; return SHOWS[0]; }

  var toastT;
  function toast(m) { var t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("show"); }, 2800); }

  /* ---------- Setup from config ---------- */
  function setXmas(on) {
    document.body.classList.toggle("xmas", !!on);
    $("demo-tag").textContent = (on ? "¡Feliz Navidad desde La Líder 93.5!" : "La Líder 93.5 FM · Knoxville") + (LIVE ? "" : " · Versión de prueba");
  }
  setXmas(C.CHRISTMAS);
  document.querySelectorAll("[data-link]").forEach(function (a) { if (C[a.dataset.link]) a.href = C[a.dataset.link]; });
  document.querySelectorAll("[data-tel]").forEach(function (a) { a.href = telHref(C[a.dataset.tel]); });
  document.querySelectorAll("[data-text]").forEach(function (s) { s.textContent = C[s.dataset.text] || ""; });
  $("demo-key-note").textContent = C.RAFFLE_ENDPOINT ? "" : "Versión de prueba: las participaciones no se envían. ";
  $("version").textContent = "Versión " + APP_VERSION + (LIVE ? "" : " (prueba)");

  /* ---------- Navigation ---------- */
  var curView = "envivo";
  function go(v) {
    document.querySelectorAll("main").forEach(function (m) { m.classList.add("hidden"); });
    $("v-" + v).classList.remove("hidden"); $("v-" + v).scrollTop = 0;
    var tab = { concurso: "comunidad", listo: "comunidad", carro: "mas" }[v] || v;
    document.querySelectorAll("nav button").forEach(function (b) { b.classList.toggle("act", b.dataset.tab === tab); if (b.dataset.tab === tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    curView = v; renderMini();
    if (v === "concurso") renderCount();
  }

  /* ---------- Now playing ---------- */
  function renderNow() {
    var sh = current();
    $("hero-show").textContent = sh.name; $("hero-host").textContent = sh.host; $("hero-time").textContent = fmt(sh.s) + " – " + fmt(sh.e);
    var title, artist;
    if (LIVE && np) { title = np.title; artist = np.artist || sh.name; }
    else if (LIVE) { title = sh.name; artist = "La mejor música latina"; }
    else { var s = SONGS[st.song]; title = s[0]; artist = s[1]; }
    $("np-title").textContent = title; $("np-artist").textContent = artist;
    $("car-title").textContent = title; $("car-artist").textContent = artist; $("car-show").textContent = sh.name;
    $("mini-title").textContent = title + " · " + artist;
    var lk = !!st.liked[st.song]; $("like").classList.toggle("on", lk); $("like").setAttribute("aria-pressed", lk);
    var r = $("recent"), hdr = r.previousElementSibling;
    var list = LIVE ? (np ? np.history.slice(0, 3).map(function (h) { return [h.title, h.artist, ""]; }) : []) : st.recent.slice(0, 3).map(function (i) { return SONGS[i]; });
    r.classList.toggle("hidden", !list.length); hdr.classList.toggle("hidden", !list.length);
    r.innerHTML = "";
    list.forEach(function (x, n) {
      var d = document.createElement("div"); d.className = "row";
      d.innerHTML = '<div class="thumb"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg></div><div class="t"><b></b><span></span></div><time></time>';
      d.querySelector("b").textContent = x[0]; d.querySelector("span").textContent = x[2] ? x[1] + " · " + x[2] : x[1]; d.querySelector("time").textContent = LIVE ? "" : "hace " + (4 + n * 4) + " min"; r.appendChild(d);
    });
    updateMediaSession();
  }

  /* ---------- Live stream ---------- */
  var audio = $("stream"), retries = 0;
  function updateMediaSession() {
    if (!("mediaSession" in navigator) || !window.MediaMetadata) return;
    var sh = current();
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: np ? np.title : "La Líder 93.5 FM", artist: np ? (np.artist || sh.name) : sh.name, album: "En vivo · Knoxville", artwork: [{ src: "assets/logo.png", sizes: "256x256", type: "image/png" }] });
      navigator.mediaSession.setActionHandler("play", function () { if (!st.playing) toggle(); });
      navigator.mediaSession.setActionHandler("pause", function () { if (st.playing) toggle(); });
    } catch (e) {}
  }
  // In the phone app, the sound plays in a native player that keeps going with the
  // screen off, shows lock-screen controls and appears in Android Auto.
  var CAP = window.Capacitor, Radio = null;
  try {
    var reg = (window.capacitorExports && window.capacitorExports.registerPlugin) || (CAP && CAP.registerPlugin);
    if (CAP && CAP.isNativePlatform && CAP.isNativePlatform() && reg) Radio = reg("LiveRadio");
  } catch (e) { Radio = null; }
  function streamUrl() { return settings.ahorro_datos && C.LOW_DATA_STREAM_URL ? C.LOW_DATA_STREAM_URL : C.STREAM_URL; }

  function startStream() {
    st.loading = true; renderPlay();
    var url = streamUrl();
    if (Radio) {
      Radio.play({ url: url, subtitle: current().name + " · En vivo" }).catch(function () { st.playing = false; st.loading = false; renderPlay(); toast("No se pudo conectar. Revisa tu internet e intenta otra vez."); });
      return;
    }
    // Always reload the link so listeners hear what is live now, not what was buffered.
    audio.src = url + (url.indexOf("?") < 0 ? "?" : "&") + "t=" + Date.now();
    var p = audio.play();
    if (p && p.catch) p.catch(function () { st.playing = false; st.loading = false; renderPlay(); toast("No se pudo conectar. Revisa tu internet e intenta otra vez."); });
  }
  function stopStream() {
    if (Radio) { Radio.stop().catch(function () {}); return; }
    audio.pause(); audio.removeAttribute("src"); audio.load();
  }
  if (Radio) {
    // Keep the play button in step with the native player (lock screen, car, headphones).
    var onNative = function (s) {
      if (!s) return;
      var wasPlaying = st.playing;
      st.playing = !!s.playWhenReady;
      st.loading = st.playing && (!!s.buffering || (!!s.idle && !s.playing));
      if (wasPlaying && !st.playing && s.gaveUp) toast("Se perdió la señal. Toca play para intentar otra vez.");
      renderPlay();
    };
    Radio.addListener("state", onNative);
    Radio.getState().then(onNative).catch(function () {});
  }
  audio.addEventListener("playing", function () { st.loading = false; retries = 0; renderPlay(); });
  audio.addEventListener("waiting", function () { st.loading = true; renderPlay(); });
  function onStreamError() {
    if (!st.playing || Radio) return;
    if (retries < 3) { retries++; setTimeout(function () { if (st.playing) startStream(); }, 1500 * retries); }
    else { st.playing = false; st.loading = false; renderPlay(); toast("Se perdió la señal. Toca play para intentar otra vez."); }
  }
  audio.addEventListener("error", onStreamError);
  audio.addEventListener("ended", onStreamError);

  function toggle() {
    st.playing = !st.playing;
    if (LIVE) { if (st.playing) startStream(); else { stopStream(); st.loading = false; } }
    else if (st.playing) toast("Versión de prueba: aquí sonará La Líder en vivo");
    renderPlay();
  }
  function renderPlay() {
    var p = st.playing; document.body.classList.toggle("playing", p && !st.loading);
    [$("play"), $("car-play")].forEach(function (b) { b.innerHTML = p ? PAUSE : PLAY; b.setAttribute("aria-label", p ? "Pausar" : "Escuchar en vivo"); });
    $("play").classList.toggle("loading", st.loading);
    $("mini-play").innerHTML = p ? PAUSE.replace(/34/g, "22") : PLAY.replace(/36/g, "22");
    var m = Math.floor(st.secs / 60), s = st.secs % 60;
    $("elapsed").textContent = p ? (st.loading ? "Conectando…" : "Escuchando · " + m + ":" + (s < 10 ? "0" : "") + s) : (st.secs ? "En pausa" : "Toca para escuchar");
    renderMini();
  }
  function renderMini() { $("mini").classList.toggle("hidden", !(st.playing && curView !== "envivo" && curView !== "carro")); }
  setInterval(function () {
    if (!st.playing || st.loading) return; st.secs++;
    if (!LIVE && st.secs % 25 === 0) { st.recent.unshift(st.song); st.song = (st.song + 1) % SONGS.length; st.recent = st.recent.filter(function (i) { return i !== st.song; }); renderNow(); }
    renderPlay();
  }, 1000);
  setInterval(renderNow, 60000); // keep the show name current as hours change

  /* Song titles from Radio.co. Their titles look like "Artist - Song". */
  function splitTitle(t) { var i = String(t || "").indexOf(" - "); return i > 0 ? { artist: t.slice(0, i).trim(), title: t.slice(i + 3).trim() } : { artist: "", title: String(t || "").trim() }; }
  function loadNowPlaying() {
    if (!LIVE || !C.NOWPLAYING_URL) return;
    fetch(C.NOWPLAYING_URL, { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
      var cur = d && d.current_track; if (!cur || !cur.title) return;
      var c = splitTitle(cur.title);
      var hist = (d.history || []).map(function (h) { return splitTitle(h.title); }).filter(function (h) { return h.title && h.title !== c.title; });
      np = { title: c.title, artist: c.artist, history: hist };
      renderNow();
    }).catch(function () {}); // keep showing the program name
  }
  loadNowPlaying(); setInterval(loadNowPlaying, 30000);

  /* ---------- Schedule ---------- */
  function renderDays() {
    var n = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"], d = $("days"); d.innerHTML = "";
    n.forEach(function (x, i) { var b = document.createElement("button"); b.className = "day" + (i === st.day ? " sel" : ""); b.textContent = x; b.setAttribute("aria-pressed", i === st.day); b.onclick = function () { st.day = i; renderDays(); renderSlots(); }; d.appendChild(b); });
  }
  function renderSlots() {
    var w = $("slots"); w.innerHTML = ""; var now = current(), today = st.day === new Date().getDay();
    SHOWS.slice(0, 6).forEach(function (sh, i) {
      var isNow = today && sh === now; var on = !!st.bells[i]; var el = document.createElement("div"); el.className = "slot" + (isNow ? " now" : "");
      el.innerHTML = '<div class="hr"><b></b><span></span></div><div class="info">' + (isNow ? "<small>EN VIVO AHORA</small>" : "") + "<b></b><span></span></div>";
      el.querySelector(".hr b").textContent = fmt(sh.s); el.querySelector(".hr span").textContent = "a " + fmt(sh.e); el.querySelector(".info b").textContent = sh.name; el.querySelector(".info span").textContent = sh.host;
      var b = document.createElement("button");
      if (isNow) { b.className = "bell"; b.setAttribute("aria-label", "Escuchar ahora"); b.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>'; b.onclick = function () { if (!st.playing) toggle(); go("envivo"); }; }
      else {
        b.className = "bell" + (on ? " on" : ""); b.setAttribute("aria-label", "Recordarme: " + sh.name); b.setAttribute("aria-pressed", on);
        b.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="' + (on ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" fill="none"/></svg>';
        // DEMO: the choice is saved, but the reminder itself needs notifications (docs/PLAN.md part 4).
        b.onclick = function () { st.bells[i] = !st.bells[i]; store("bells", st.bells); renderSlots(); toast(st.bells[i] ? "Guardado: " + sh.name + ". Los avisos llegan pronto." : "Aviso quitado"); };
      }
      el.appendChild(b); w.appendChild(el);
    });
  }

  /* ---------- Christmas raffle ---------- */
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  var MAX = C.MAX_ENTRIES_PER_DAY || 3;
  var giveaway = null; // the giveaway open on the Concurso screen, from the Sheet
  function renderCount() {
    var id = giveaway ? giveaway.id : "";
    if (st.entries.d !== today() || (st.entries.s || "") !== id) st.entries = { d: today(), n: 0, s: id };
    $("f-count").textContent = st.entries.n + " de " + MAX;
  }
  function entryOk(name) {
    st.entries.n++; store("entries", st.entries);
    $("ok-title").textContent = "¡Ya estás participando, " + name.split(" ")[0] + "!";
    $("ok-id").textContent = "Participación " + st.entries.n + " de " + MAX + " hoy · " + new Date().toLocaleTimeString("es-US", { hour: "numeric", minute: "2-digit" });
    go("listo");
  }
  $("cform").addEventListener("submit", function (e) {
    e.preventDefault(); var err = $("f-err"); renderCount();
    var n = $("f-name").value.trim(), t = $("f-tel").value.replace(/\D/g, ""), m = $("f-email").value.trim();
    if (n.length < 3) return err.textContent = "Escribe tu nombre completo.";
    if (t.length < 10) return err.textContent = "Escribe un teléfono de 10 dígitos.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)) return err.textContent = "Escribe un correo electrónico válido.";
    if (!$("f-ok").checked) return err.textContent = "Acepta las reglas oficiales para participar.";
    if (st.entries.n >= MAX) return err.textContent = "Ya usaste tus " + MAX + " participaciones de hoy. Vuelve mañana.";
    err.textContent = "";
    if (!C.RAFFLE_ENDPOINT) return entryOk(n); // DEMO: nothing is sent
    var btn = $("f-send"); btn.disabled = true; btn.textContent = "Enviando…";
    // text/plain avoids an extra permission check that Google Apps Script does not answer.
    fetch(C.RAFFLE_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ type: "raffle", name: n, phone: t, email: m, optIn: $("f-news").checked, sentAt: new Date().toISOString(), app: appTag(), sorteo: giveaway ? giveaway.id : undefined }) })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (res && res.ok) entryOk(n);
        else if (res && res.error === "limit") err.textContent = "Ya usaste tus participaciones de hoy. Vuelve mañana.";
        else if (res && res.error === "closed") { err.textContent = "Este sorteo ya cerró. Gracias por participar."; loadContent(true); }
        else err.textContent = "No se pudo enviar. Intenta otra vez en un momento.";
      })
      .catch(function () { err.textContent = "No se pudo enviar. Revisa tu internet e intenta otra vez."; })
      .then(function () { btn.disabled = false; btn.textContent = "Participar"; });
  });

  /* ---------- Audio greeting ---------- */
  var rec = null, recChunks = [], recBlob = null, recT, recS = 0, recStream = null;
  var MAXS = C.GREETING_MAX_SECONDS || 30;
  $("rec-note").textContent = C.GREETINGS_ENDPOINT ? "Tu saludo llega a la cabina de La Líder." : "Versión de prueba: puedes grabar y escucharte, pero el saludo no se envía.";
  function openSheet(id) { $(id).classList.add("open"); }
  function stopMic() { if (recStream) { recStream.getTracks().forEach(function (t) { t.stop(); }); recStream = null; } }
  function resetRec() { clearInterval(recT); $("rec-btn").classList.remove("on"); recS = 0; recBlob = null; $("rec-time").textContent = "0:00"; $("rec-send").disabled = true; $("rec-preview").classList.add("hidden"); $("rec-preview").removeAttribute("src"); }
  function closeSheets() { document.querySelectorAll(".sheet-bg").forEach(function (s) { s.classList.remove("open"); }); if (rec && rec.state === "recording") rec.stop(); stopMic(); resetRec(); }
  function stopRecording() { clearInterval(recT); $("rec-btn").classList.remove("on"); if (rec && rec.state === "recording") rec.stop(); }
  $("open-rec").onclick = function () { openSheet("rec-sheet"); };
  $("rec-btn").onclick = function () {
    if ($("rec-btn").classList.contains("on")) return stopRecording();
    if (!navigator.mediaDevices || !window.MediaRecorder) return toast("Este teléfono no permite grabar desde la app.");
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      resetRec(); recStream = stream; recChunks = [];
      rec = new MediaRecorder(stream);
      rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) recChunks.push(ev.data); };
      rec.onstop = function () { stopMic(); if (!recChunks.length) return; recBlob = new Blob(recChunks, { type: rec.mimeType || "audio/webm" }); $("rec-preview").src = URL.createObjectURL(recBlob); $("rec-preview").classList.remove("hidden"); $("rec-send").disabled = false; };
      rec.start(); $("rec-btn").classList.add("on");
      recT = setInterval(function () { recS++; $("rec-time").textContent = "0:" + (recS < 10 ? "0" : "") + recS; if (recS >= MAXS) stopRecording(); }, 1000);
    }).catch(function () { toast("Para grabar, permite el micrófono en los ajustes del teléfono."); });
  };
  $("rec-send").onclick = function () {
    if (!recBlob) return;
    if (!C.GREETINGS_ENDPOINT) { closeSheets(); return toast("Versión de prueba: el saludo no se envió."); }
    var btn = $("rec-send"); btn.disabled = true; btn.textContent = "Enviando…";
    var fr = new FileReader();
    fr.onload = function () {
      fetch(C.GREETINGS_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ type: "greeting", mimeType: recBlob.type, seconds: recS, audioBase64: String(fr.result).split(",")[1], sentAt: new Date().toISOString(), app: appTag() }) })
        .then(function (r) { return r.json(); })
        .then(function (res) { if (res && res.ok) { closeSheets(); toast("¡Saludo enviado a la cabina!"); } else toast("No se pudo enviar. Intenta otra vez."); })
        .catch(function () { toast("No se pudo enviar. Revisa tu internet."); })
        .then(function () { btn.disabled = false; btn.textContent = "Enviar a la cabina"; });
    };
    fr.readAsDataURL(recBlob);
  };
  $("open-rules").onclick = function (e) { e.preventDefault(); openSheet("rules-sheet"); };
  document.querySelectorAll(".sheet-bg").forEach(function (s) { s.addEventListener("click", function (e) { if (e.target === s || e.target.hasAttribute("data-close")) closeSheets(); }); });

  /* ---------- Local news (headlines from NEWS_FEED_URL, refreshed by itself) ---------- */
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function ago(d) {
    var m = Math.floor((Date.now() - d.getTime()) / 60000);
    if (isNaN(m)) return "";
    if (m < 60) return "hace " + Math.max(1, m) + " min";
    var h = Math.floor(m / 60); if (h < 24) return "hace " + h + (h === 1 ? " hora" : " horas");
    var dd = Math.floor(h / 24); return dd === 1 ? "ayer" : "hace " + dd + " días";
  }
  // Two automatic headline lists: local news and Latin music news.
  var FEEDS = [
    { key: "news", url: C.NEWS_FEED_URL, count: C.NEWS_COUNT, name: C.NEWS_SOURCE_NAME, list: "news-list", src: "news-source" },
    { key: "music", url: C.MUSIC_NEWS_FEED_URL, count: C.MUSIC_NEWS_COUNT, name: C.MUSIC_NEWS_SOURCE_NAME, list: "music-list", src: "music-source" }
  ];
  function renderNews(f, items) {
    var box = $(f.list); if (!box || !items || !items.length) return;
    box.innerHTML = items.map(function (n) {
      var img = /^https:\/\//.test(n.img || "") ? ' style="width:64px;height:64px;background:url(\'' + encodeURI(n.img).replace(/'/g, "%27") + '\') center/cover"' : ' style="width:64px;height:64px"';
      var href = /^https:\/\//.test(n.link || "") ? n.link : "#";
      return '<a class="card row news" href="' + esc(href) + '" target="_blank" rel="noopener"><div class="thumb"' + img + '></div><div class="t"><b>' + esc(n.title) + '</b><span>' + esc(ago(new Date(n.date))) + '</span></div></a>';
    }).join("");
    $(f.src).textContent = "Noticias de " + (f.name || "") + ". Toca un titular para leerlo completo.";
  }
  var MRSS = "http://search.yahoo.com/mrss/";
  function itemImage(it) {
    var enc = it.getElementsByTagName("enclosure")[0];
    if (enc && /^image\//.test(enc.getAttribute("type") || "image/")) return enc.getAttribute("url") || "";
    var m = it.getElementsByTagNameNS(MRSS, "content");
    for (var i = 0; i < m.length; i++) { var med = m[i].getAttribute("medium"), ty = m[i].getAttribute("type") || ""; if (med === "image" || /^image\//.test(ty)) return m[i].getAttribute("url") || ""; }
    var th = it.getElementsByTagNameNS(MRSS, "thumbnail")[0];
    return th ? th.getAttribute("url") || "" : "";
  }
  function loadFeed(f) {
    if (!f.url) return;
    fetch(f.url, { cache: "no-store" }).then(function (r) { return r.text(); }).then(function (xml) {
      var doc = new DOMParser().parseFromString(xml, "text/xml"), all = [], seen = {};
      var items = doc.getElementsByTagName("item");
      for (var i = 0; i < items.length; i++) {
        var it = items[i], g = function (tag) { var e = it.getElementsByTagName(tag)[0]; return e ? e.textContent.trim() : ""; };
        var title = g("title").replace(/<[^>]*>/g, "").trim(); if (!title || seen[title]) continue;
        seen[title] = 1;
        all.push({ title: title, link: g("link"), date: g("pubDate"), img: itemImage(it) });
      }
      // Newest first, even when the feed lists them out of order.
      all.sort(function (x, y) { return (new Date(y.date).getTime() || 0) - (new Date(x.date).getTime() || 0); });
      var out = all.slice(0, f.count || 5);
      if (out.length) { store(f.key, out); renderNews(f, out); }
    }).catch(function () {});
  }
  function loadNews() { FEEDS.forEach(loadFeed); }
  FEEDS.forEach(function (f) { renderNews(f, store(f.key)); });
  loadNews(); setInterval(loadNews, 15 * 60 * 1000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) loadNews(); });

  /* ---------- Content the station changes from its Google Sheet and calendar ----------
   * Giveaways, sponsors, notices, events and the Christmas look come from
   * CONTENT_URL (the Sheet's Apps Script). The last copy is kept on the phone,
   * so the app shows it right away and also without internet. */
  var content = store("content") || { sorteos: [], patrocinadores: [], avisos: [], eventos: [] };
  function img(u) { return /^https:\/\/[^\s"'()<>]+$/.test(u || "") ? u : ""; }
  function bg(u) { return img(u) ? "background-image:url('" + img(u) + "')" : ""; }
  function actionHref(a) {
    a = String(a || "").trim();
    if (/^https?:\/\//.test(a)) return a;
    if (a.replace(/\D/g, "").length >= 10) return telHref(a);
    if (/^[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(a)) return "https://" + a;
    return "";
  }
  function giveawayCard(g, big) {
    var el = document.createElement("button");
    el.className = "feature" + (img(g.foto) ? " has-photo" : ""); el.style.cssText = "border:none;text-align:left;" + (img(g.foto) ? "background-image:linear-gradient(180deg,rgba(18,22,20,.25),rgba(18,16,17,.9)),url('" + img(g.foto) + "')" : "");
    el.innerHTML = "<small></small><b></b><p></p>" + (big ? '<span class="btn" style="align-self:flex-start">Participar</span>' : "");
    el.querySelector("small").textContent = "SORTEO" + (g.fecha ? " · " + g.fecha.toUpperCase() : "");
    el.querySelector("b").textContent = g.titulo || g.id;
    el.querySelector("p").textContent = big ? (g.texto || "Llena tus datos en la app para participar.") : ((g.textoVivo || g.texto || "Llena tus datos en la app para participar.") + " Toca para participar.");
    el.onclick = function () { openGiveaway(g); };
    return el;
  }
  function openGiveaway(g) {
    giveaway = g; MAX = g.max || C.MAX_ENTRIES_PER_DAY || 3;
    $("c-tag").textContent = "SORTEO" + (g.fecha ? " · " + g.fecha.toUpperCase() : "") + " · SOLO EN LA APP";
    $("c-title").textContent = g.titulo || g.id;
    $("c-text").textContent = g.texto || "Llena tus datos para participar. Escucha La Líder para saber si ganaste.";
    // The official rules come from the Reglas column. Until that is filled in, show only
    // the lines the station's rules draft opens and closes with, so there is never a second set.
    $("rules-text").textContent = g.reglas || "Organiza: LA LIDER LLC, que opera La Líder 93.5 FM (WKZX), Knoxville, TN.\nNo hace falta comprar nada para participar ni para ganar.\nApple Inc. y Google LLC no patrocinan, no apoyan ni organizan este sorteo, y no tienen ninguna relación con él.\nLas reglas completas de este sorteo se publican pronto.";
    renderCount(); go("concurso");
  }
  function sponsorBox(p) {
    var href = p.web || (p.tel ? telHref(p.tel) : "");
    var el = document.createElement(href ? "a" : "div");
    el.className = "sponsor sp-real"; if (href) { el.href = href; if (p.web) { el.target = "_blank"; el.rel = "noopener"; } }
    el.innerHTML = (img(p.foto) ? '<div class="sp-logo" style="' + bg(p.foto) + '"></div>' : "") + '<div><small>PATROCINADOR</small><br><b></b><br><span></span></div>';
    el.querySelector("b").textContent = p.nombre; el.querySelector("span").textContent = p.texto || "";
    return el;
  }
  function eventRow(ev) {
    var el = document.createElement("div"); el.className = "card ev";
    el.innerHTML = '<div class="row" style="gap:12px;align-items:center"><div class="thumb" style="width:56px;height:56px;background:var(--red);color:#fff;flex-direction:column;font-size:11px;font-weight:800"><span></span><b style="font-family:Archivo,sans-serif;font-size:18px"></b></div><div class="t" style="flex:1;min-width:0"><b></b><span></span></div><a class="bell" aria-label="Agregar a mi calendario" target="_blank" rel="noopener"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></a></div>' + (img(ev.foto) ? '<div class="ev-photo" style="' + bg(ev.foto) + '"></div>' : "") + (ev.detalles ? '<p class="ev-more"></p>' : "");
    el.querySelector(".thumb span").textContent = ev.mes || ""; el.querySelector(".thumb b").textContent = ev.dia || "";
    el.querySelector(".t b").textContent = ev.titulo; el.querySelector(".t span").textContent = [ev.cuando, ev.lugar].filter(Boolean).join(" · ");
    if (ev.detalles) el.querySelector(".ev-more").textContent = ev.detalles;
    var a = el.querySelector("a.bell");
    if (ev.inicio) a.href = "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(ev.titulo) + "&dates=" + encodeURIComponent(ev.inicio + "/" + (ev.fin || ev.inicio)) + "&location=" + encodeURIComponent(ev.lugar || "") + "&details=" + encodeURIComponent((ev.detalles || "") + "\n\nLa Líder 93.5 FM");
    else a.remove();
    if (img(ev.foto) || ev.detalles) el.addEventListener("click", function (e) { if (!e.target.closest("a")) el.classList.toggle("open"); });
    return el;
  }
  function noticeCard(n) {
    var el = document.createElement("div"); el.className = "card notice";
    el.style.cssText = "flex-direction:column;gap:8px;border-color:#E21F29;display:flex";
    var href = actionHref(n.accion);
    el.innerHTML = (img(n.foto) ? '<div class="ev-photo" style="display:block;' + bg(n.foto) + '"></div>' : "") + (n.etiqueta ? '<span style="font-size:11px;font-weight:800;letter-spacing:1px;color:var(--red-tx)"></span>' : "") + (n.titulo ? '<b style="font-family:Archivo,sans-serif;font-size:20px;line-height:1.15"></b>' : "") + (n.texto ? '<p class="sub" style="line-height:1.45;color:var(--ink);white-space:pre-line;margin:0"></p>' : "") + (href && n.boton ? '<a class="btn ghost" style="align-self:flex-start;min-height:44px;font-size:14px"></a>' : "");
    if (n.etiqueta) el.querySelector("span").textContent = n.etiqueta.toUpperCase();
    if (n.titulo) el.querySelector("b").textContent = n.titulo;
    if (n.texto) el.querySelector("p").textContent = n.texto;
    var b = el.querySelector("a.btn"); if (b) { b.textContent = n.boton; b.href = href; if (/^https?:/.test(href)) { b.target = "_blank"; b.rel = "noopener"; } }
    return el;
  }
  function renderContent() {
    var c = content, gs = c.sorteos || [], sp = c.patrocinadores || [];
    if (typeof c.navidad === "boolean") setXmas(c.navidad);
    var ev = $("envivo-giveaway"); ev.innerHTML = ""; if (gs[0]) ev.appendChild(giveawayCard(gs[0], false));
    var cg = $("com-giveaways"); cg.innerHTML = ""; gs.forEach(function (g) { cg.appendChild(giveawayCard(g, true)); });
    var cn = $("com-notices"); cn.innerHTML = ""; (c.avisos || []).forEach(function (n) { cn.appendChild(noticeCard(n)); });
    var live = sp.filter(function (p) { return p.donde !== "comunidad"; });
    var es = $("envivo-sponsor"); es.innerHTML = "";
    if (live.length) es.appendChild(sponsorBox(live[Math.floor(Math.random() * live.length)]));
    var cs = $("com-sponsors"); cs.innerHTML = ""; sp.filter(function (p) { return p.donde !== "envivo"; }).forEach(function (p) { cs.appendChild(sponsorBox(p)); });
    var e = $("events"); e.innerHTML = "";
    if ((c.eventos || []).length) c.eventos.forEach(function (x) { e.appendChild(eventRow(x)); });
    else e.innerHTML = '<div class="card"><p class="sub" style="margin:0">No hay eventos anunciados por ahora. Escucha La Líder para enterarte.</p></div>';
    // If the giveaway open on screen was taken down, go back to Comunidad.
    if (giveaway && !gs.some(function (g) { return g.id === giveaway.id; })) { giveaway = null; if (curView === "concurso") go("comunidad"); }
    else if (giveaway) giveaway = gs.filter(function (g) { return g.id === giveaway.id; })[0];
  }
  var contentAt = 0;
  function loadContent(force) {
    var url = C.CONTENT_URL; if (!url) return;
    if (!force && Date.now() - contentAt < 5 * 60 * 1000) return; // at most every 5 minutes
    contentAt = Date.now();
    fetch(url + (url.indexOf("?") < 0 ? "?" : "&") + "v=" + APP_VERSION, { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.ok) return;
      content = { navidad: d.navidad, sorteos: d.sorteos || [], patrocinadores: d.patrocinadores || [], avisos: d.avisos || [], eventos: d.eventos || [] };
      store("content", content); renderContent();
    }).catch(function () {});
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) loadContent(); });

  /* ---------- Everything else ---------- */
  document.addEventListener("click", function (e) { var g = e.target.closest("[data-go]"); if (g) { go(g.dataset.go); return; } var t = e.target.closest("[data-toast]"); if (t) toast(t.dataset.toast); });
  $("play").onclick = toggle; $("car-play").onclick = toggle; $("mini-play").onclick = toggle;
  $("like").onclick = function () { st.liked[st.song] = !st.liked[st.song]; renderNow(); toast(st.liked[st.song] ? "Te gusta esta canción" : "Quitado de tus favoritas"); };
  $("share").onclick = function () {
    var msg = LIVE ? "Estoy escuchando La Líder 93.5 FM en vivo. " + (C.WEBSITE || "") : "Estoy escuchando " + SONGS[st.song][0] + " de " + SONGS[st.song][1] + " en La Líder 93.5";
    if (navigator.share) { navigator.share({ text: msg }).catch(function () {}); return; }
    try { navigator.clipboard.writeText(msg).then(function () { toast("Copiado para compartir"); }, function () { toast(msg); }); } catch (x) { toast(msg); }
  };
  document.querySelectorAll(".switch").forEach(function (s) {
    var k = s.dataset.setting, set = function (on) { s.classList.toggle("on", on); s.setAttribute("aria-pressed", on); };
    set(!!settings[k]);
    s.onclick = function () {
      settings[k] = !settings[k]; store("settings", settings); set(settings[k]);
      if (k === "ahorro_datos" && st.playing && LIVE) startStream(); // switch quality right away
    };
  });
  try { var hd = new Date().toLocaleDateString("es-US", { weekday: "long", day: "numeric", month: "long" }); $("hdr-date").textContent = hd.charAt(0).toUpperCase() + hd.slice(1); } catch (e) {}

  renderNow(); renderPlay(); renderDays(); renderSlots(); renderContent(); loadContent(true); go("envivo");
})();
