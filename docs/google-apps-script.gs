/**
 * La Líder 93.5 · receiver for raffle entries and audio greetings.
 * Free option using a Google Sheet + Google Drive (see docs/PLAN.md, parts 2 and 3).
 *
 * Setup (one time, about 10 minutes):
 *  1. Use the Google Sheet "La Líder app · Sorteo y saludos" (already made in your
 *     Drive). Entries land in its "Sorteo" tab: name, phone and email. No keyword.
 *  2. (Step removed: the raffle no longer uses a keyword.)
 *  3. Make a Google Drive folder called "Saludos La Líder" and copy its ID
 *     (the long code at the end of the folder's web address) into FOLDER_ID below.
 *  4. In the Sheet: Extensions > Apps Script. Paste this whole file. Save.
 *  5. Deploy > New deployment > Web app. "Execute as: Me", "Who has access: Anyone".
 *  6. Copy the web app link (ends in /exec) into config.js as
 *     RAFFLE_ENDPOINT and GREETINGS_ENDPOINT (the same link works for both).
 */
var FOLDER_ID = "PEGA_AQUI_EL_ID_DE_LA_CARPETA";
var MAX_PER_PHONE_PER_DAY = 3;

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
  var sheet = ss.getSheetByName("Sorteo");
  if (sheet.getLastRow() === 0) sheet.appendRow(["Fecha y hora", "Nombre", "Teléfono", "Correo", "Acepta avisos", "App"]);
  var today = Utilities.formatDate(new Date(), "America/New_York", "yyyy-MM-dd");
  var rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getValues() : [];
  var count = rows.filter(function (r) {
    return String(r[2]) === phone && Utilities.formatDate(new Date(r[0]), "America/New_York", "yyyy-MM-dd") === today;
  }).length;
  if (count >= MAX_PER_PHONE_PER_DAY) return { ok: false, error: "limit" };
  sheet.appendRow([new Date(), name, phone, email, d.optIn ? "Sí" : "No", safe(String(d.app || "").slice(0, 40))]);
  return { ok: true };
}

// Stops typed text from being read by the Sheet as a formula.
function safe(t) { return /^[=+\-@]/.test(t) ? "'" + t : t; }

function greeting(d) {
  if (!d.audioBase64) return { ok: false, error: "data" };
  var bytes = Utilities.base64Decode(d.audioBase64);
  if (bytes.length > 3 * 1024 * 1024) return { ok: false, error: "too_big" };
  var ext = /mp4|m4a|aac/.test(d.mimeType || "") ? ".m4a" : /ogg/.test(d.mimeType || "") ? ".ogg" : ".webm";
  var stamp = Utilities.formatDate(new Date(), "America/New_York", "yyyy-MM-dd HH.mm.ss");
  var blob = Utilities.newBlob(bytes, d.mimeType || "audio/webm", "Saludo " + stamp + ext);
  DriveApp.getFolderById(FOLDER_ID).createFile(blob);
  return { ok: true };
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
