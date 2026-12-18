/**
 * La Líder 93.5 · the app's connection to the station's Google Sheet.
 *
 *  - Sends the app its changeable content: giveaways, sponsors, notices
 *    (tabs Sorteos, Patrocinadores, Avisos), events from the station's
 *    Google Calendar, and the Christmas look on or off (tab Ajustes).
 *  - Receives giveaway entries. Each giveaway gets its own tab,
 *    "Entradas - <name of the giveaway>".
 *  - Receives audio greetings into the Drive folder "Saludos La Líder".
 *
 * To update it (about 5 minutes):
 *  1. In the Sheet: Extensions > Apps Script. Select all the old code,
 *     delete it, paste this whole file, and press Save.
 *  2. Only for event pictures: on the left, next to Services, press +,
 *     pick Google Calendar API, press Add.
 *  3. Deploy > Manage deployments > the pencil (Edit) > Version: New version
 *     > Deploy. Keep the same deployment, so the app's link stays the same.
 *     Google may ask you to allow access to the calendar: that is this script.
 *
 * Apps already on phones (version 2.0.0) keep working: their entries go to
 * the old "Sorteo" tab, as before.
 */
var FOLDER_ID = "1LAUEpTBUTfXOjuSoTBlQN65ounnKJMnA"; // Drive folder "Saludos La Líder"
var DEFAULT_MAX_PER_DAY = 3;
var EVENT_DAYS_AHEAD = 60;
var TZ = "America/New_York";
var ENTRY_HEADERS = ["Fecha y hora", "Nombre", "Teléfono", "Correo", "Acepta avisos", "App", "Veces que entró este teléfono"];

/* ================= Content for the app (GET) ================= */

function doGet(e) {
  try {
    var cache = CacheService.getScriptCache();
    var hit = cache.get("contenido");
    if (hit) return text(hit);
    var out = JSON.stringify(content());
    if (out.length < 90000) cache.put("contenido", out, 60); // one minute, so changes show fast
    return text(out);
  } catch (err) {
    return reply({ ok: false, error: "server" });
  }
}

function content() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var aj = settings(ss);
  return {
    ok: true,
    navidad: yes(aj["look de navidad"], true),
    sorteos: rows(ss, "Sorteos").filter(function (r) { return yes(r[0]) && r[1]; }).map(function (r) {
      return { id: clean(r[1]), titulo: clean(r[2]), texto: clean(r[3]), foto: picture(r[4]), fecha: dateText(r[5]), reglas: clean(r[6]), max: Number(r[7]) || DEFAULT_MAX_PER_DAY, textoVivo: clean(r[8]) };
    }),
    patrocinadores: rows(ss, "Patrocinadores").filter(function (r) { return yes(r[0]) && r[1]; }).map(function (r) {
      return { nombre: clean(r[1]), texto: clean(r[2]), foto: picture(r[3]), web: link(r[4]), tel: clean(r[5]), donde: where(r[6]) };
    }),
    avisos: rows(ss, "Avisos").filter(function (r) { return yes(r[0]) && (r[2] || r[3]); }).map(function (r) {
      return { etiqueta: clean(r[1]), titulo: clean(r[2]), texto: clean(r[3]), foto: picture(r[4]), boton: clean(r[5]), accion: clean(r[6]) };
    }),
    eventos: events(aj["calendario de eventos"])
  };
}

// Rows under the header row of a tab, or none if the tab is missing.
function rows(ss, name) {
  var sh = ss.getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(sh.getLastColumn(), 9)).getValues();
}

// Ajustes tab: the label in column A, the value in column B.
function settings(ss) {
  var sh = ss.getSheetByName("Ajustes"), out = {};
  if (!sh || sh.getLastRow() < 1) return out;
  sh.getRange(1, 1, sh.getLastRow(), 2).getValues().forEach(function (r) {
    var k = String(r[0]).toLowerCase().replace(/\(.*\)/, "").trim();
    if (k) out[k] = r[1];
  });
  return out;
}

function events(calId) {
  calId = String(calId || "").trim();
  if (!calId) return [];
  var now = new Date(), until = new Date(now.getTime() + EVENT_DAYS_AHEAD * 864e5), list = [];
  try {
    // With the Google Calendar API service added, attached flyers come through too.
    var res = Calendar.Events.list(calId, { timeMin: now.toISOString(), timeMax: until.toISOString(), singleEvents: true, orderBy: "startTime", maxResults: 30 });
    (res.items || []).forEach(function (ev) {
      if (ev.status === "cancelled" || (ev.visibility === "private")) return;
      var allDay = !ev.start.dateTime;
      var start = allDay ? dayDate(ev.start.date) : new Date(ev.start.dateTime);
      var end = allDay ? dayDate(ev.end.date) : new Date(ev.end.dateTime);
      var desc = plain(ev.description);
      var att = (ev.attachments || []).filter(function (a) { return /^image\//.test(a.mimeType || "") && a.fileId; })[0];
      list.push(oneEvent(ev.summary, start, end, allDay, ev.location, desc, att ? driveImage(att.fileId) : picture(firstLink(desc))));
    });
  } catch (noApi) {
    var cal = CalendarApp.getCalendarById(calId);
    if (!cal) return [];
    cal.getEvents(now, until).slice(0, 30).forEach(function (ev) {
      var desc = plain(ev.getDescription());
      list.push(oneEvent(ev.getTitle(), ev.getStartTime(), ev.getEndTime(), ev.isAllDayEvent(), ev.getLocation(), desc, picture(firstLink(desc))));
    });
  }
  return list;
}

function oneEvent(title, start, end, allDay, place, desc, foto) {
  var f = function (d, p) { return Utilities.formatDate(d, TZ, p); };
  var months = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
  var days = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  var hour = function (d) { return f(d, "h:mm a").replace(":00", "").replace("AM", "AM").replace("PM", "PM"); };
  return {
    titulo: clean(title) || "Evento",
    mes: months[Number(f(start, "M")) - 1],
    dia: f(start, "d"),
    cuando: days[Number(f(start, "u")) % 7] + " " + f(start, "d") + " " + months[Number(f(start, "M")) - 1].toLowerCase() + " · " + (allDay ? "Todo el día" : hour(start) + " a " + hour(end)),
    lugar: clean(place),
    detalles: clean(desc.replace(/https?:\/\/\S+/g, "").trim()).slice(0, 600),
    foto: foto,
    inicio: allDay ? f(start, "yyyyMMdd") : Utilities.formatDate(start, "UTC", "yyyyMMdd'T'HHmmss'Z'"),
    fin: allDay ? f(end, "yyyyMMdd") : Utilities.formatDate(end, "UTC", "yyyyMMdd'T'HHmmss'Z'")
  };
}

function dayDate(s) { var p = String(s).split("-"); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 12); }
function plain(html) { return String(html || "").replace(/<br\s*\/?>/gi, "\n").replace(/<\/p>/gi, "\n").replace(/<a [^>]*href="([^"]+)"[^>]*>[^<]*<\/a>/gi, " $1 ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim(); }
function firstLink(t) { var m = String(t || "").match(/https?:\/\/\S+/); return m ? m[0] : ""; }

// A Google Drive link becomes a picture the app can show (the file must be
// shared as "Anyone with the link"). Other https picture links pass as they are.
function picture(v) {
  var s = String(v || "").trim(), m = s.match(/\/d\/([\w-]{20,})/) || s.match(/[?&]id=([\w-]{20,})/);
  if (m) return driveImage(m[1]);
  return /^https:\/\/\S+$/.test(s) ? s : "";
}
function driveImage(id) { return "https://drive.google.com/thumbnail?id=" + id + "&sz=w1200"; }
function link(v) { var s = String(v || "").trim(); if (!s) return ""; if (!/^https?:\/\//.test(s)) s = "https://" + s; return /^https?:\/\/[^\s]+$/.test(s) ? s : ""; }
function where(v) { var s = String(v || "").toLowerCase(); return /vivo/.test(s) && !/dos|ambos|comunidad/.test(s) ? "envivo" : /comunidad/.test(s) && !/dos|ambos|vivo/.test(s) ? "comunidad" : "ambos"; }
function dateText(v) {
  if (v instanceof Date) {
    var m = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
    return Utilities.formatDate(v, TZ, "d") + " de " + m[Number(Utilities.formatDate(v, TZ, "M")) - 1];
  }
  return clean(v);
}
function yes(v, dflt) { var s = String(v == null ? "" : v).trim().toLowerCase(); if (!s) return !!dflt; return /^(s[ií]|si|yes|x|true|1)$/.test(s) || v === true; }
function clean(v) { return String(v == null ? "" : v).trim(); }

/* ================= Entries and greetings (POST) ================= */

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    if (data.type === "raffle") return reply(raffle(data));
    if (data.type === "greeting") return reply(greeting(data));
    return reply({ ok: false, error: "unknown" });
  } catch (err) {
    return reply({ ok: false, error: "server" });
  }
}

function raffle(d) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var phone = String(d.phone || "").replace(/\D/g, "").slice(-10);
  var name = safe(String(d.name || "").trim().slice(0, 80));
  var email = safe(String(d.email || "").trim().slice(0, 120));
  if (phone.length < 10 || name.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: "data" };

  var tab = "Sorteo", max = DEFAULT_MAX_PER_DAY; // apps from before version 2.1.0 send no giveaway name
  if (d.sorteo) {
    var row = rows(ss, "Sorteos").filter(function (r) { return yes(r[0]) && clean(r[1]) === String(d.sorteo); })[0];
    if (!row) return { ok: false, error: "closed" };
    tab = ("Entradas - " + clean(row[1])).replace(/[\[\]\*\?\/\\:]/g, " ").slice(0, 90);
    max = Number(row[7]) || DEFAULT_MAX_PER_DAY;
  }

  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var sheet = ss.getSheetByName(tab) || ss.insertSheet(tab);
    if (sheet.getLastRow() === 0) { sheet.appendRow(ENTRY_HEADERS); sheet.setFrozenRows(1); sheet.getRange(1, 1, 1, ENTRY_HEADERS.length).setFontWeight("bold"); }
    var today = Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd");
    var past = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getValues() : [];
    var same = past.filter(function (r) { return String(r[2]) === phone; });
    var todayCount = same.filter(function (r) { return r[0] instanceof Date && Utilities.formatDate(r[0], TZ, "yyyy-MM-dd") === today; }).length;
    if (todayCount >= max) return { ok: false, error: "limit" };
    var row2 = [new Date(), name, phone, email, d.optIn ? "Sí" : "No", safe(String(d.app || "").slice(0, 40))];
    if (tab !== "Sorteo") row2.push(same.length + 1);
    sheet.appendRow(row2);
  } finally { lock.releaseLock(); }
  return { ok: true };
}

// Stops typed text from being read by the Sheet as a formula.
function safe(t) { return /^[=+\-@]/.test(t) ? "'" + t : t; }

function greeting(d) {
  if (!d.audioBase64) return { ok: false, error: "data" };
  var bytes = Utilities.base64Decode(d.audioBase64);
  if (bytes.length > 3 * 1024 * 1024) return { ok: false, error: "too_big" };
  var ext = /mp4|m4a|aac/.test(d.mimeType || "") ? ".m4a" : /ogg/.test(d.mimeType || "") ? ".ogg" : ".webm";
  var stamp = Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd HH.mm.ss");
  var blob = Utilities.newBlob(bytes, d.mimeType || "audio/webm", "Saludo " + stamp + ext);
  DriveApp.getFolderById(FOLDER_ID).createFile(blob);
  return { ok: true };
}

function reply(obj) { return text(JSON.stringify(obj)); }
function text(s) { return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON); }
