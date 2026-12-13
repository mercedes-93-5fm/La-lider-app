/**
 * La Líder 93.5 · receiver for raffle entries and audio greetings.
 * Free option using a Google Sheet + Google Drive (see docs/PLAN.md, parts 2 and 3).
 *
 * Setup (one time, about 10 minutes):
 *  1. Make a Google Sheet called "La Líder app". Add two tabs:
 *       "Sorteo"   (raffle entries)    and   "Ajustes" (settings).
 *  2. In "Ajustes", put the word  PALABRA  in cell A1 and today's keyword in B1.
 *     Change B1 each day; the app checks entries against it.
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
  var keyword = String(ss.getSheetByName("Ajustes").getRange("B1").getValue()).trim().toUpperCase();
  if (!keyword || String(d.keyword || "").trim().toUpperCase() !== keyword) return { ok: false, error: "keyword" };
  var phone = String(d.phone || "").replace(/\D/g, "").slice(-10);
  var name = String(d.name || "").slice(0, 80);
  if (phone.length < 10 || name.length < 3) return { ok: false, error: "data" };
  var sheet = ss.getSheetByName("Sorteo");
  if (sheet.getLastRow() === 0) sheet.appendRow(["Fecha y hora", "Nombre", "Teléfono", "Palabra", "Acepta avisos", "App"]);
  var today = Utilities.formatDate(new Date(), "America/New_York", "yyyy-MM-dd");
  var rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getValues() : [];
  var count = rows.filter(function (r) {
    return String(r[2]) === phone && Utilities.formatDate(new Date(r[0]), "America/New_York", "yyyy-MM-dd") === today;
  }).length;
  if (count >= MAX_PER_PHONE_PER_DAY) return { ok: false, error: "limit" };
  sheet.appendRow([new Date(), name, phone, keyword, d.optIn ? "Sí" : "No", String(d.app || "")]);
  return { ok: true };
}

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
