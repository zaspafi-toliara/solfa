/**
 * Fianarana Solfa — login (Google Apps Script)
 *
 * SETUP (once):
 *  1. Create a new Google Sheet (e.g. "Fianarana Solfa — Fidirana").
 *  2. Extensions → Apps Script. Delete the sample code, paste this whole file, Save.
 *  3. Choose the function "setup" in the toolbar and click Run (accept the permissions).
 *     → it creates the tab "Mpampiasa" with the columns, and a secret key.
 *  4. Deploy → New deployment → type "Web app"
 *       Execute as: Me      Who has access: Anyone
 *     Copy the Web app URL (ends with /exec) and paste it in js/config.js of the app.
 *  5. Fill the sheet: one row per person.
 *
 * Columns of "Mpampiasa":
 *   ID | Anarana | PIN | Karazany | Voasakana | Daty fiafarana | Fidirana farany | Isan'ny fidirana
 *   - ID           : the ZA SPaFi member ID, or a guest ID (e.g. V-0001)
 *   - PIN          : the PIN (column is formatted as text so 0123 stays 0123)
 *   - Karazany     : Mpikambana / Vahiny / Mpampianatra
 *   - Voasakana    : tick the box to block a person (unticked = can log in)
 *   - Daty fiafarana (optional): after this date the login stops working (useful for guests)
 *   - Fidirana farany, Isan'ny fidirana: filled automatically
 *
 * Menu "🎵 Solfa" in the sheet: create a guest login (random ID + PIN) in one click.
 * After changing this code: Deploy → Manage deployments → Edit → Version: New version → Deploy
 * (the URL stays the same).
 */

const SHEET = 'Mpampiasa';
const HEAD = ['ID', 'Anarana', 'PIN', 'Karazany', 'Voasakana', 'Daty fiafarana', 'Fidirana farany', "Isan'ny fidirana"];
const MAX_FAILS = 5;          // wrong PINs allowed…
const LOCK_MINUTES = 15;      // …before the ID is locked for this long
const TOKEN_DAYS = 60;        // a phone stays logged in at most this long without re-checking

// ---------------- web app ----------------
function doPost(e) {
  let req = {};
  try { req = JSON.parse(e.postData.contents || '{}'); } catch (err) { return out({ ok: false, err: 'bad_request' }); }
  if (req.action === 'login') return out(login(String(req.id || ''), String(req.pin || '')));
  if (req.action === 'check') return out(check(String(req.id || ''), String(req.token || '')));
  return out({ ok: false, err: 'unknown_action' });
}
function doGet() { return out({ ok: true, app: 'Fianarana Solfa login' }); }

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function login(id, pin) {
  id = norm(id); pin = String(pin).trim();
  if (!id || !pin) return { ok: false, err: 'empty' };
  const cache = CacheService.getScriptCache();
  const fk = 'fail_' + id;
  const fails = Number(cache.get(fk) || 0);
  if (fails >= MAX_FAILS) return { ok: false, err: 'locked', minutes: LOCK_MINUTES };

  const u = findUser(id);
  if (!u || u.pin !== pin) {
    cache.put(fk, String(fails + 1), LOCK_MINUTES * 60);
    return { ok: false, err: 'wrong', left: Math.max(0, MAX_FAILS - fails - 1) };
  }
  const why = blocked(u);
  if (why) return { ok: false, err: why };
  cache.remove(fk);
  stamp(u);
  const exp = Date.now() + TOKEN_DAYS * 86400000;
  return { ok: true, id: u.id, name: u.name, role: u.role, token: sign(u.id, exp), exp: exp };
}

/** re-check a phone that is already logged in (no PIN sent again) */
function check(id, token) {
  id = norm(id);
  const parts = token.split('.');
  if (parts.length !== 2) return { ok: false, err: 'token' };
  const exp = Number(parts[0]);
  if (!exp || sign(id, exp) !== token) return { ok: false, err: 'token' };
  const u = findUser(id);
  if (!u) return { ok: false, err: 'wrong' };
  const why = blocked(u);
  if (why) return { ok: false, err: why };
  stamp(u);
  const nexp = Date.now() + TOKEN_DAYS * 86400000;
  return { ok: true, id: u.id, name: u.name, role: u.role, token: sign(u.id, nexp), exp: nexp };
}

// ---------------- helpers ----------------
function norm(id) { return String(id).trim().toUpperCase(); }

function findUser(id) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET);
  if (!sh) return null;
  const vals = sh.getDataRange().getDisplayValues();   // display values keep leading zeros
  for (let r = 1; r < vals.length; r++) {
    if (norm(vals[r][0]) === id && id) {
      return {
        row: r + 1, id: vals[r][0].trim(), name: vals[r][1].trim(), pin: vals[r][2].trim(),
        role: vals[r][3].trim() || 'Mpikambana', active: vals[r][4], until: sh.getRange(r + 1, 6).getValue()
      };
    }
  }
  return null;
}

function blocked(u) {
  const a = String(u.active).trim().toUpperCase();
  if (a === 'TRUE' || a === 'ENY' || a === 'OUI' || a === '1') return 'inactive';
  if (u.until instanceof Date && u.until.getTime() + 86400000 < Date.now()) return 'expired';
  return '';
}

function stamp(u) {
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(SHEET);
    const n = Number(sh.getRange(u.row, 8).getValue()) || 0;
    sh.getRange(u.row, 7, 1, 2).setValues([[new Date(), n + 1]]);
  } catch (e) { /* not critical */ }
}

function secret() {
  const p = PropertiesService.getScriptProperties();
  let s = p.getProperty('SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('SECRET', s); }
  return s;
}
function sign(id, exp) {
  const raw = Utilities.computeHmacSha256Signature(norm(id) + '|' + exp, secret());
  return exp + '.' + Utilities.base64EncodeWebSafe(raw).replace(/=+$/, '');
}

// ---------------- sheet setup & menu ----------------
function setup() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  if (sh.getLastRow() === 0) sh.appendRow(HEAD);
  sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold').setBackground('#1d4e89').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  sh.getRange('A:A').setNumberFormat('@');
  sh.getRange('C:C').setNumberFormat('@');
  sh.getRange('F:F').setNumberFormat('dd/MM/yyyy');
  sh.getRange('G:G').setNumberFormat('dd/MM/yyyy HH:mm');
  const roles = SpreadsheetApp.newDataValidation().requireValueInList(['Mpikambana', 'Vahiny', 'Mpampianatra'], true).build();
  sh.getRange('D2:D1000').setDataValidation(roles);
  sh.getRange('E2:E1000').insertCheckboxes();
  sh.setColumnWidths(1, 8, 130);
  secret();
  SpreadsheetApp.getUi().alert('Vita! Fenoy ny tabilao «' + SHEET + '», avy eo: Deploy → New deployment → Web app.');
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('🎵 Solfa')
    .addItem('Mamorona fidirana vahiny (30 andro)', 'newGuest')
    .addItem('Mamorona fidirana vahiny (7 andro)', 'newGuest7')
    .addSeparator()
    .addItem('Avereno ny fikirana (setup)', 'setup')
    .addToUi();
}
function newGuest7() { newGuest(7); }
function newGuest(days) {
  days = typeof days === 'number' ? days : 30;
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('Fidirana vahiny', 'Anaran\'ilay vahiny:', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET);
  const ids = sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 1).getDisplayValues().map(x => x[0]);
  let n = 1, id;
  do { id = 'V-' + String(n++).padStart(4, '0'); } while (ids.indexOf(id) >= 0);
  const pin = String(Math.floor(1000 + Math.random() * 9000));
  const until = new Date(Date.now() + days * 86400000);
  sh.appendRow([id, r.getResponseText().trim(), pin, 'Vahiny', false, until, '', 0]);
  sh.getRange(sh.getLastRow(), 5).insertCheckboxes();
  ui.alert('Fidirana vahiny', 'ID: ' + id + '\nPIN: ' + pin + '\nMandeha hatramin\'ny: ' +
    Utilities.formatDate(until, Session.getScriptTimeZone(), 'dd/MM/yyyy'), ui.ButtonSet.OK);
}
