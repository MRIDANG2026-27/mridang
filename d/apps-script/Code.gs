/** MRIDANG 2026-27 backend (Google Apps Script) - setup steps are in README.md
 *
 * What it builds in your Google account:
 *   - THIS sheet:
 *       "Summary"            : every event with registrations, fee collected and a link to its own sheet
 *       "All Registrations"  : one row per participant (all their events in one cell)
 *   - One SEPARATE Google Sheet file per event (30 files) in the Drive folder "Mridang Event Sheets".
 *     A participant who joins Dance and Fashion Show gets one row in the Dance sheet (with the Dance fee)
 *     and one row in the Fashion Show sheet (with the Fashion Show fee). You can share each event file
 *     with that event's head so they only see their own event.
 *   - Photos (college ID card + payment screenshot) in Drive: "Mridang Registrations" > "ID Cards" / "Payment Screenshots".
 */
var FOLDER = 'Mridang Registrations', EVENT_FOLDER = 'Mridang Event Sheets';
var MASTER = 'All Registrations', SUMMARY = 'Summary';
var EVENTS = [
  "Beyond the Rhythm",
  "United in Rhythm",
  "Beyond the Voice",
  "Beatbox Revolt",
  "Beyond the Bars",
  "Micdrop Harmonics",
  "Rhythmic Rang Beats",
  "Acoustic Artistry",
  "Ink Harmonics",
  "Bass on the Tips",
  "Cadence of Crimson",
  "Beats Per Frame",
  "Frame Fusion",
  "Algo-Rhythm",
  "Pitch & Pixel",
  "BGMI",
  "Free Fire",
  "COD Mobile",
  "Brainwave",
  "Echoes of Thought",
  "Clash of Titans",
  "Crown of Rhythm",
  "Melody of Style",
  "Flavors-E-Fest",
  "Boundary Bash",
  "Goal Storm",
  "Strike & Slide",
  "Mystic Mate",
  "Tug of Thunder",
  "Shuttle Symphony"
];
var LABELS = {
  "Beyond the Rhythm": "Solo / Duet Dance",
  "United in Rhythm": "Group Dance",
  "Beyond the Voice": "Solo Singing",
  "Beatbox Revolt": "Beat Boxing",
  "Beyond the Bars": "Rap",
  "Micdrop Harmonics": "Stand Up Comedy",
  "Rhythmic Rang Beats": "Rangoli",
  "Acoustic Artistry": "Poster Making",
  "Ink Harmonics": "Tattoo",
  "Bass on the Tips": "Nail Art",
  "Cadence of Crimson": "Mehendi",
  "Beats Per Frame": "Photography",
  "Frame Fusion": "Reel Making",
  "Algo-Rhythm": "AI",
  "Pitch & Pixel": "Canva",
  "BGMI": "",
  "Free Fire": "",
  "COD Mobile": "",
  "Brainwave": "Quiz Game",
  "Echoes of Thought": "Group Discussion",
  "Clash of Titans": "CL War",
  "Crown of Rhythm": "Mr and Ms. Mridang",
  "Melody of Style": "Fashion Show",
  "Flavors-E-Fest": "Master Chef",
  "Boundary Bash": "Cricket",
  "Goal Storm": "Football",
  "Strike & Slide": "Carrom",
  "Mystic Mate": "Chess",
  "Tug of Thunder": "Tug of War",
  "Shuttle Symphony": "Badminton Doubles"
};
var MHEAD = ['Reg ID', 'Submitted', 'Name', 'Username (CC)', 'Mobile', 'College', 'Events', 'Total Fee', 'ID Card', 'Payment Proof', 'Checked In', 'Gmail', 'Mail Status', 'UTR No.'];
var EHEAD = ['Reg ID', 'Submitted', 'Name', 'Username (CC)', 'Mobile', 'College', 'Event', 'Event Fee', 'ID Card', 'Payment Proof', 'Gmail', 'UTR No.'];
var SHEAD = ['Event', 'Registrations', 'Fee Collected', 'Event Sheet'];
/* Password for the NUCLEAR BOMB tab (list/delete) in admin.html. MUST be the same as NUKE_PASS in config.js */
var ADMIN_KEY = 'nuclear bomb';
var CHECKED_COL = 11; /* "Checked In" column in the master tab */
var MAIL_COL = 13;    /* "Mail Status" column in the master tab: pending / sent / retry N: reason */
var EMAIL_COL = 12;   /* "Gmail" column in the master tab (col 11 in event sheets) */
var FEE_COL = 8;      /* "Event Fee" column in every event sheet */

/* ---------- helpers ---------- */
var QUEUE = '_Queue';
/* "Solo / Duet Dance (Beyond the Rhythm)" - the name shown in sheets, summary and file names */
function label_(t) { var s = LABELS[t]; return s ? s + ' (' + t + ')' : t; }

function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
/* stop spreadsheet formula injection: text starting with = + - @ is stored as plain text */
function clean_(v, max) {
  v = String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, max || 120);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}
function styleHead_(s, n) { s.setFrozenRows(1); s.getRange(1, 1, 1, n).setFontWeight('bold').setBackground('#4a2fbd').setFontColor('#ffffff'); }
function tab_(name, head) {
  var ss = ss_(), s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); s.appendRow(head); styleHead_(s, head.length); }
  return s;
}
function folder_(parent, name) {
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
function dfolder_(name) {
  var it = DriveApp.getFoldersByName(name);
  return it.hasNext() ? it.next() : DriveApp.createFolder(name);
}

/* SPEED: Drive folder lookups are slow, so their ids are remembered after the first time */
function folderCached_(key, make) {
  var p = PropertiesService.getScriptProperties(), m;
  try { m = JSON.parse(p.getProperty('FOLDER_IDS') || '{}'); } catch (e) { m = {}; }
  if (m[key]) { try { return DriveApp.getFolderById(m[key]); } catch (e) {} }
  var f = make(); m[key] = f.getId(); p.setProperty('FOLDER_IDS', JSON.stringify(m));
  return f;
}
function rootFolder_() { return folderCached_('root', function () { return dfolder_(FOLDER); }); }
function subFolder_(sub) { return folderCached_(sub, function () { return folder_(rootFolder_(), sub); }); }
function eventFolder_() { return folderCached_('events', function () { return dfolder_(EVENT_FOLDER); }); }

function saveImage_(img, sub, fileName) {
  if (!img || !img.base64) return '';
  var mime = String(img.mimeType || '');
  if (!/^image\//.test(mime)) throw new Error('Only image files are allowed.');
  var blob = Utilities.newBlob(Utilities.base64Decode(img.base64), mime, fileName);
  return subFolder_(sub).createFile(blob).getUrl();
}

/* old sheets made before the Gmail column existed: add the missing header cell once */
function ensureHead_(s, head) {
  var n = head.length;
  if (String(s.getRange(1, n).getValue()) !== head[n - 1]) {
    s.getRange(1, n).setValue(head[n - 1]).setFontWeight('bold').setBackground('#4a2fbd').setFontColor('#ffffff');
  }
}
function esc_(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function firstName_(n) { var s = String(n || '').trim().split(/\s+/)[0] || 'Friend'; return s.charAt(0).toUpperCase() + s.slice(1); }

/* ---------- the entry-pass email ----------
   Shows: name, username (CC code), events, fee, dates. NEVER the college name.
   The QR is attached to the mail itself (inline + as a PNG file), so Gmail never hides it. */
function passHtml_(qrSrc, id, name, cc, events, fee) {
  var evRows = events.map(function (e) {
    return '<tr><td style="padding:5px 0;font-size:14px;color:#1b1f3b;line-height:1.4">&#127926;&nbsp; ' + esc_(e) + '</td></tr>';
  }).join('');
  var row = function (k, v) {
    return '<tr><td style="padding:9px 0;border-bottom:1px solid #eceaf6;font-size:11px;letter-spacing:1.5px;color:#8a86a8;text-transform:uppercase;width:38%">' + k +
      '</td><td style="padding:9px 0;border-bottom:1px solid #eceaf6;font-size:15px;color:#1b1f3b;font-weight:700;text-align:right">' + v + '</td></tr>';
  };
  return '' +
  '<div style="background:#070b26;padding:26px 12px;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif">' +
  '<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="width:100%;max-width:440px;margin:0 auto">' +
    '<tr><td style="text-align:center;padding:6px 0 18px">' +
      '<div style="font-size:30px;font-weight:900;letter-spacing:9px;color:#ffd88a">MRIDANG</div>' +
      '<div style="font-size:11px;letter-spacing:4px;color:#9aa3d9;margin-top:6px">2026 &ndash; 27 &nbsp;&bull;&nbsp; BEYOND THE BEATS</div>' +
    '</td></tr>' +
    '<tr><td style="text-align:center;padding:0 10px 18px">' +
      '<div style="font-size:22px;font-weight:700;color:#ffffff">You&rsquo;re in, ' + esc_(cc) + '! &#127881;</div>' +
      '<div style="font-size:14px;color:#b7bde6;margin-top:8px;line-height:1.5">Your registration is confirmed.<br>Here is your official entry pass.</div>' +
    '</td></tr>' +
    '<tr><td style="background:#ffffff;border-radius:18px;padding:22px 22px 12px;border-top:6px solid #ffd88a">' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' +
        '<tr><td style="text-align:center">' +
          '<div style="font-size:11px;letter-spacing:3px;color:#6b4fd6;font-weight:700">ENTRY PASS</div>' +
          '<img src="' + qrSrc + '" width="210" height="210" alt="Your entry QR" style="display:block;margin:14px auto 10px;border:1px solid #eceaf6;border-radius:10px;padding:8px;background:#fff">' +
          '<div style="font-size:12px;color:#8a86a8">Show this QR at the entry desk</div>' +
        '</td></tr>' +
        '<tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0">' +
          row('Reg ID', esc_(id)) +
          row('Username', esc_(cc)) +
          row('Total fee', '&#8377;' + esc_(fee)) +
          row('Dates', '07 &amp; 08 Jan 2027') +
        '</table></td></tr>' +
        '<tr><td style="padding:14px 0 6px"><div style="font-size:11px;letter-spacing:1.5px;color:#8a86a8;text-transform:uppercase;margin-bottom:4px">Your events</div>' +
          '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + evRows + '</table></td></tr>' +
      '</table>' +
    '</td></tr>' +
    '<tr><td style="padding:18px 6px 4px">' +
      '<div style="background:#111845;border:1px solid #2a3380;border-radius:14px;padding:14px 16px;color:#d7dcff;font-size:13px;line-height:1.7">' +
        '<b style="color:#ffd88a">Before you come</b><br>' +
        '&#9989; Carry your college ID card<br>' +
        '&#9989; Reach the venue 1 hour before your event<br>' +
        '&#9989; Keep this QR ready on your phone (a screenshot works too)' +
      '</div>' +
    '</td></tr>' +
    '<tr><td style="text-align:center;padding:16px 10px 4px;font-size:12px;color:#8e96cc;line-height:1.6">' +
      'Lost this mail? Open the Mridang website &rarr; <b style="color:#ffd88a">Get my pass</b>.<br>See you at the beats! &#129345;<br><b style="color:#ffd88a">Team Mridang</b>' +
    '</td></tr>' +
  '</table></div>';
}

/* returns 'sent' on success, otherwise the reason it failed (never throws) */
function sendPass_(to, id, name, cc, events, fee, passUrl) {
  try {
    if (MailApp.getRemainingDailyQuota() < 1) return 'quota finished (resets in 24h)';
    var data = /^https?:\/\/[^\s"'<>]+$/.test(String(passUrl || '')) ? passUrl : id;
    var qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=500x500&margin=2&format=png&data=' + encodeURIComponent(data);
    var blob = null;
    try {
      var r = UrlFetchApp.fetch(qrUrl, { muteHttpExceptions: true });
      if (r.getResponseCode() === 200) blob = r.getBlob().setName('Mridang-Pass-' + id + '.png');
    } catch (e) { blob = null; }
    var opt = {
      to: to,
      /* Reg ID in the subject: two registrations from one person are two DIFFERENT mails, so Gmail never folds them into one thread */
      subject: '\uD83C\uDF9F\uFE0F Mridang 2026-27 entry pass ' + id + ' - ' + events[0] + (events.length > 1 ? ' +' + (events.length - 1) + ' more' : ''),
      name: 'Team Mridang',
      htmlBody: passHtml_(blob ? 'cid:mridangqr' : qrUrl, id, name, cc, events, fee),
      body: 'Hi ' + cc + ',\n\nYour Mridang 2026-27 registration is confirmed!\n\nReg ID: ' + id + '\nUsername: ' + cc +
        '\nEvents: ' + events.join(', ') + '\nTotal fee: Rs ' + fee + '\nDates: 07 & 08 Jan 2027\n\nShow your QR at the entry desk and carry your college ID card. ' +
        'Reach 1 hour before your event.\nLost this mail? Open the Mridang website > Get my pass.\n\nTeam Mridang'
    };
    if (blob) { opt.inlineImages = { mridangqr: blob }; opt.attachments = [blob]; }
    MailApp.sendEmail(opt);
    return 'sent';
  } catch (e) { return 'error: ' + String(e && e.message || e).slice(0, 120); }
}

/* ---------- mail status + automatic retry ----------
   The pass mail is sent RIGHT AWAY inside doPost (see below). The result is written in the "Mail Status" column.
   If it failed, the 1-minute background worker tries again (up to 8 times) so a pass never silently disappears. */
var PENDING_MAIL = null;
function writeMailStatus_(id, status) {
  var s = tab_(MASTER, MHEAD), last = s.getLastRow();
  if (last < 2) return;
  var ids = s.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (ids[i][0] === id) { s.getRange(i + 2, MAIL_COL).setValue(status); return; }
}
function setMailStatus_(id, status) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return;
  try { writeMailStatus_(id, status); } finally { lock.releaseLock(); }
}
function passBase_() { return PropertiesService.getScriptProperties().getProperty('PASS_BASE') || ''; }
function retryMails_() {
  var s = ss_().getSheetByName(MASTER);
  if (!s) return;
  var last = s.getLastRow();
  if (last < 2) return;
  var v = s.getRange(2, 1, last - 1, MAIL_COL).getValues(), now = Date.now(), done = 0, base = passBase_();
  for (var i = 0; i < v.length && done < 8; i++) {
    var st = String(v[i][MAIL_COL - 1] || '');
    if (!/^(pending|retry \d)/.test(st)) continue;           /* old rows (empty status) are never re-mailed */
    var sub = v[i][1] instanceof Date ? v[i][1].getTime() : 0;
    if (now - sub < 90000 || now - sub > 3 * 864e5) continue; /* too fresh: doPost is still sending it / too old: give up */
    var m = st.match(/^retry (\d+)/), n = (m ? Number(m[1]) : 0) + 1;
    var evs = String(v[i][6]).split(', ');
    var res = sendPass_(String(v[i][11]), String(v[i][0]), String(v[i][2]), String(v[i][3]), evs, v[i][7], base ? base + v[i][0] : '');
    s.getRange(i + 2, MAIL_COL).setValue(res === 'sent' ? 'sent' : (n >= 8 ? 'gave up: ' + res : 'retry ' + n + ': ' + res));
    done++;
    if (/quota/.test(res)) break;
  }
}

/* ---------- one separate Google Sheet file per event ---------- */
function map_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('EVENT_FILES') || '{}'); } catch (e) { return {}; } }
function saveMap_(m) { PropertiesService.getScriptProperties().setProperty('EVENT_FILES', JSON.stringify(m)); }
function createEventFile_(title) {
  var f = SpreadsheetApp.create('Mridang 2026-27 - ' + label_(title));
  var s = f.getSheets()[0];
  s.setName('Registrations');
  s.appendRow(EHEAD);
  styleHead_(s, EHEAD.length);
  /* totals live in row 1 only, so they never count as a registration row */
  s.getRange(1, 14, 1, 4).setFormulas([['="Total entries"', '=MAX(0,COUNTA(A:A)-1)', '="Total fee"', '=SUM(H2:H)']]);
  s.getRange(1, 14, 1, 1).setFontWeight('bold'); s.getRange(1, 16, 1, 1).setFontWeight('bold');
  try { DriveApp.getFileById(f.getId()).moveTo(eventFolder_()); } catch (e) {}
  return f;
}
/* returns the event's own spreadsheet (creates it the first time, or again if it was deleted) */
function eventSheet_(title) {
  var m = map_(), f = null;
  if (m[title]) { try { f = SpreadsheetApp.openById(m[title]); } catch (e) { f = null; } }
  if (!f) { f = createEventFile_(title); m[title] = f.getId(); saveMap_(m); }
  return f;
}
/* writes registrations count + fee collected + link into the Summary tab for one event */
function updateSummary_(title, f) {
  var sum = tab_(SUMMARY, SHEAD), s = f.getSheets()[0], n = Math.max(0, s.getLastRow() - 1), fee = 0;
  if (n > 0) s.getRange(2, FEE_COL, n, 1).getValues().forEach(function (r) { fee += Number(r[0]) || 0; });
  var lb = label_(title), link = '=HYPERLINK("' + f.getUrl() + '","Open ' + lb.replace(/"/g, '""') + ' sheet")';
  var v = sum.getDataRange().getValues(), row = 0;
  for (var i = 1; i < v.length; i++) if (v[i][0] === lb || v[i][0] === title) { row = i + 1; break; }
  if (!row) { row = sum.getLastRow() + 1; sum.getRange(row, 1).setValue(lb); }
  sum.getRange(row, 2, 1, 2).setNumberFormat('0').setValues([[n, fee]]); /* real numbers, so TOTAL can add them */
  sum.getRange(row, 4).setFormula(link);
}

/* ---------- run this ONCE from the editor (Run > setup) ---------- */
function installTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'processQueue') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('processQueue').timeBased().everyMinutes(1).create();
  PropertiesService.getScriptProperties().setProperty('TRIG_ON', '1');
}
function setup() {
  var ss = ss_();
  installTrigger(); /* background worker: event sheets + email are done here, so the website never waits */
  /* remove the empty per-event tabs of the old version (only if they hold no data) */
  EVENTS.forEach(function (t) {
    var old = ss.getSheetByName(t.replace(/[\[\]*?:\/\\]/g, '').trim().slice(0, 99));
    if (old && old.getLastRow() <= 1 && ss.getSheets().length > 3) ss.deleteSheet(old);
  });
  var sum = ss.getSheetByName(SUMMARY);
  if (sum) { sum.clear(); sum.appendRow(SHEAD); styleHead_(sum, SHEAD.length); } else { sum = tab_(SUMMARY, SHEAD); }
  ensureHead_(tab_(MASTER, MHEAD), MHEAD);
  var q = tab_(QUEUE, ['Job']); try { q.hideSheet(); } catch (e) {}
  rootFolder_(); subFolder_('ID Cards'); subFolder_('Payment Screenshots'); eventFolder_();
  EVENTS.forEach(function (t) { updateSummary_(t, eventSheet_(t)); });
  var last = EVENTS.length + 2;
  sum.getRange(last, 1, 1, 3).setFormulas([['="TOTAL"', '=SUMPRODUCT(B2:B' + (last - 1) + '*1)', '=SUMPRODUCT(C2:C' + (last - 1) + '*1)']]).setFontWeight('bold');
  sum.setColumnWidth(1, 200); sum.setColumnWidth(4, 260);
  ss.setActiveSheet(sum); ss.moveActiveSheet(1);
  ss.setActiveSheet(ss.getSheetByName(MASTER)); ss.moveActiveSheet(2);
  var def = ss.getSheetByName('Sheet1');
  if (def && def.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(def);
}

/* ---------- run this from the editor if the Summary tab ever looks wrong/old (Run > refreshSummary) ---------- */
function refreshSummary() {
  var ss = ss_(), sum = ss.getSheetByName(SUMMARY);
  if (sum) { sum.clear(); sum.appendRow(SHEAD); } else { sum = ss.insertSheet(SUMMARY); sum.appendRow(SHEAD); }
  styleHead_(sum, SHEAD.length);
  EVENTS.forEach(function (t) { updateSummary_(t, eventSheet_(t)); });
  var last = EVENTS.length + 2;
  sum.getRange(last, 1, 1, 3).setFormulas([['="TOTAL"', '=SUMPRODUCT(B2:B' + (last - 1) + '*1)', '=SUMPRODUCT(C2:C' + (last - 1) + '*1)']]).setFontWeight('bold');
  sum.setColumnWidth(1, 300); sum.setColumnWidth(4, 260);
  SpreadsheetApp.flush();
}

/* ---------- background queue ----------
   The website only waits for the FAST part (photos + one row in All Registrations).
   Event sheets, Summary, deletes-cleanup and the pass email run here, one minute later. */
function queue_(job) {
  var s = tab_(QUEUE, ['Job']);
  try { s.hideSheet(); } catch (e) {}
  s.appendRow([JSON.stringify(job)]);
}
function runJob_(job, live, touched) {
  if (job.t === 'reg') {
    if (!live[job.id]) return true; /* deleted before it was processed */
    job.done = job.done || [];
    var ts = new Date(job.ts), fees = job.fees || {};
    job.evs.forEach(function (t) {
      if (job.done.indexOf(t) > -1) return;
      var f = eventSheet_(t), es = f.getSheets()[0];
      ensureHead_(es, EHEAD);
      es.appendRow([job.id, ts, job.name, job.cc, "'" + job.phone, job.college, label_(t), Number(fees[t]) || 0, job.idLink, job.payLink, job.email, "'" + (job.utr || '')]);
      job.done.push(t); touched[t] = f;
    });
    return true; /* the pass mail is NOT sent from here any more - it goes out instantly from doPost */
  }
  if (job.t === 'del') {
    var m = map_();
    EVENTS.forEach(function (t) {
      if (!m[t] || String(job.evText).indexOf(t) < 0) return;
      var f; try { f = SpreadsheetApp.openById(m[t]); } catch (e) { return; }
      var es = f.getSheets()[0], last = es.getLastRow();
      if (last > 1) {
        var ids = es.getRange(2, 1, last - 1, 1).getValues();
        for (var k = ids.length - 1; k >= 0; k--) if (ids[k][0] === job.id) es.deleteRow(k + 2);
      }
      touched[t] = f;
    });
    (job.links || []).forEach(trash_);
    return true;
  }
  if (job.t === 'delall') {
    if (job.clear) {
      var mm = map_();
      EVENTS.forEach(function (t) {
        if (!mm[t]) return;
        var f; try { f = SpreadsheetApp.openById(mm[t]); } catch (e) { return; }
        var es = f.getSheets()[0], l = es.getLastRow();
        if (l > 1) es.deleteRows(2, l - 1);
        touched[t] = f;
      });
    }
    (job.links || []).forEach(trash_);
    return true;
  }
  return true;
}
var INLINE_RUN = false; /* true only while doPost runs the queue itself right after a delete */
function processQueue() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return;
  try {
    if (!INLINE_RUN) { try { retryMails_(); } catch (e) {} }
    var s = ss_().getSheetByName(QUEUE);
    if (!s || s.getLastRow() < 2) return;
    var n = s.getLastRow() - 1, rows = s.getRange(2, 1, n, 1).getValues();
    var master = tab_(MASTER, MHEAD), ml = master.getLastRow(), live = {};
    if (ml > 1) master.getRange(2, 1, ml - 1, 1).getValues().forEach(function (r) { live[String(r[0])] = 1; });
    var touched = {}, keep = [], t0 = Date.now(), budget = INLINE_RUN ? 45000 : 230000;
    for (var i = 0; i < rows.length; i++) {
      var job; try { job = JSON.parse(rows[i][0]); } catch (e) { continue; }
      if (Date.now() - t0 > budget) { keep.push(JSON.stringify(job)); continue; } /* out of time: continue next minute */
      var ok = false;
      try { ok = runJob_(job, live, touched); } catch (e) { job.err = String(e && e.message || e); ok = false; }
      if (!ok) { job.tries = (job.tries || 0) + 1; if (job.tries < 6) keep.push(JSON.stringify(job)); }
    }
    s.getRange(2, 1, n, 1).clearContent();
    if (keep.length) s.getRange(2, 1, keep.length, 1).setValues(keep.map(function (k) { return [k]; }));
    Object.keys(touched).forEach(function (t) { try { updateSummary_(t, touched[t]); } catch (e) {} });
  } finally { lock.releaseLock(); }
}

/* ---------- slot limits (set from admin.html > SLOTS tab) ---------- */
/* Stored in Script Properties as {"Event Title": {limit: N (0 = unlimited), closed: true/false}} */
function slotCfg_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('SLOTS') || '{}'); } catch (e) { return {}; } }
function slots_() {
  var cfg = slotCfg_(), s = tab_(MASTER, MHEAD), n = s.getLastRow() - 1, cnt = {}, byLabel = {}, out = {};
  EVENTS.forEach(function (t) { cnt[t] = 0; byLabel[label_(t)] = t; });
  if (n > 0) s.getRange(2, 7, n, 1).getValues().forEach(function (r) { /* col 7 = "Events" in the master tab */
    String(r[0]).split(', ').forEach(function (x) { var t = byLabel[x.trim()]; if (t) cnt[t]++; });
  });
  EVENTS.forEach(function (t) {
    var c = cfg[t] || {}, lim = Math.max(0, Math.floor(Number(c.limit) || 0)), closed = !!c.closed;
    out[t] = { count: cnt[t], limit: lim, closed: closed, full: closed || (lim > 0 && cnt[t] >= lim) };
  });
  return { ok: true, slots: out };
}
function setSlots_(d) {
  var inp = d.slots || {}, cfg = {};
  EVENTS.forEach(function (t) {
    var c = inp[t] || {};
    cfg[t] = { limit: Math.max(0, Math.floor(Number(c.limit) || 0)), closed: !!c.closed };
  });
  PropertiesService.getScriptProperties().setProperty('SLOTS', JSON.stringify(cfg));
  return slots_();
}

/* ---------- registration (FAST path) ---------- */
function register_(d) {
  var name = clean_(d.name, 80), cc = clean_(d.cc, 40), college = clean_(d.college, 120), phone = String(d.phone || '').trim();
  var id = String(d.id || '');
  if (!/^MRD-[A-Z0-9]{4,10}$/.test(id)) return { ok: false, error: 'Invalid registration ID.' };
  if (!name || !cc || !college) return { ok: false, error: 'Name, username (CC code) and college are required.' };
  if (!/^\d{10}$/.test(phone)) return { ok: false, error: 'Mobile number must be exactly 10 digits.' };
  var email = String(d.email || '').trim().toLowerCase();
  if (!/^[a-z0-9._%+\-]+@gmail\.com$/.test(email)) return { ok: false, error: 'A valid Gmail address (example@gmail.com) is required.' };
  var evs = Array.isArray(d.events) ? d.events.map(function (e) { return String(e).trim(); }).filter(Boolean).slice(0, 40) : [];
  if (!evs.length) return { ok: false, error: 'Select at least one event.' };
  if (!d.idCard || !d.idCard.base64) return { ok: false, error: 'College ID card photo is required.' };
  var utr = String(d.utr || '').replace(/\D/g, '');
  if (!/^\d{12}$/.test(utr)) return { ok: false, error: 'A valid 12-digit UTR / UPI reference number is required.' };
  if (!d.paymentProof || !d.paymentProof.base64) return { ok: false, error: 'Payment screenshot is required.' };

  var master = tab_(MASTER, MHEAD);
  ensureHead_(master, MHEAD);
  var ml = master.getLastRow();
  var ids = ml > 1 ? master.getRange(2, 1, ml - 1, 1).getValues() : [];
  for (var i = 0; i < ids.length; i++) if (ids[i][0] === id) return { ok: true, duplicate: true }; /* retry of an already saved form */

  /* slot check: block the registration if any chosen event is full or switched off by the admin */
  var sl = slots_().slots, fullEv = evs.filter(function (t) { return sl[t] && sl[t].full; });
  if (fullEv.length) return { ok: false, full: fullEv, error: 'Slots are full for: ' + fullEv.join(', ') + '. Please unselect it and try again.' };

  var safeCc = cc.replace(/[^\w.-]/g, '');
  var idLink = saveImage_(d.idCard, 'ID Cards', id + '_' + safeCc + '_idcard');
  var payLink = saveImage_(d.paymentProof, 'Payment Screenshots', id + '_' + safeCc + '_payment');
  var now = new Date(), total = Number(d.totalFee) || 0, fees = d.eventFees || {};
  var evText = evs.map(label_).join(', ');

  master.appendRow([id, now, name, cc, "'" + phone, college, evText, total, idLink, payLink, '', email, 'pending', "'" + utr]);
  var passUrl = String(d.passUrl || '');
  if (/^https?:\/\//.test(passUrl) && passUrl.slice(-id.length) === id) PropertiesService.getScriptProperties().setProperty('PASS_BASE', passUrl.slice(0, -id.length));
  PENDING_MAIL = { id: id, email: email, name: name, cc: cc, evs: evs.map(label_), total: total, passUrl: passUrl };
  queue_({ t: 'reg', id: id, ts: now.getTime(), name: name, cc: cc, college: college, phone: phone, email: email, evs: evs, fees: fees,
           total: total, utr: utr, idLink: idLink, payLink: payLink, passUrl: String(d.passUrl || '') });
  return { ok: true, queued: true };
}

/* ---------- admin: list / delete (password protected) ---------- */
function fmt_(v) { return v instanceof Date ? Utilities.formatDate(v, Session.getScriptTimeZone(), 'dd MMM yyyy, HH:mm') : (v ? String(v) : ''); }
function list_() {
  var s = tab_(MASTER, MHEAD), n = s.getLastRow() - 1, out = [];
  if (n > 0) s.getRange(2, 1, n, MHEAD.length).getValues().forEach(function (r) {
    out.push({ id: String(r[0]), submitted: fmt_(r[1]), name: String(r[2]), cc: String(r[3]), college: String(r[5]), events: String(r[6]), fee: r[7], checkedIn: fmt_(r[10]), email: String(r[11] || ''), mail: String(r[12] || ''), utr: String(r[13] || '') });
  });
  return { ok: true, rows: out };
}
function trash_(url) {
  try { var m = String(url || '').match(/[-\w]{25,}/); if (m) DriveApp.getFileById(m[0]).setTrashed(true); } catch (e) {}
}
/* FAST: removes the person from All Registrations right now; event files + photos are cleaned in the background */
function delete_(id) {
  var s = tab_(MASTER, MHEAD), last = s.getLastRow(), row = 0;
  if (last < 2) return { ok: false, error: 'Not found' };
  var ids = s.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (ids[i][0] === id) { row = i + 2; break; }
  if (!row) return { ok: false, error: 'Not found' };
  var rec = s.getRange(row, 1, 1, MHEAD.length).getValues()[0];
  s.deleteRow(row);
  queue_({ t: 'del', id: id, evText: String(rec[6]), links: [rec[8], rec[9]] });
  return { ok: true };
}
/* wipes ALL registrations (use to clear test data before the real event) */
function deleteAll_() {
  var s = tab_(MASTER, MHEAD), last = s.getLastRow(), links = [];
  if (last > 1) {
    s.getRange(2, 9, last - 1, 2).getValues().forEach(function (r) { if (r[0]) links.push(r[0]); if (r[1]) links.push(r[1]); });
    s.deleteRows(2, last - 1);
  }
  var q = ss_().getSheetByName(QUEUE);
  if (q && q.getLastRow() > 1) q.getRange(2, 1, q.getLastRow() - 1, 1).clearContent(); /* drop pending registrations */
  var first = true;
  do {
    queue_({ t: 'delall', clear: first, links: links.splice(0, 80) });
    first = false;
  } while (links.length);
  return { ok: true };
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  var out, run = false, forceRun = false;
  try {
    var d = JSON.parse(e.postData.contents);
    if (d.action === 'register') { out = json_(register_(d)); run = true; }
    else if (d.action === 'list' || d.action === 'delete' || d.action === 'deleteall') {
      if (String(d.key || '') !== ADMIN_KEY) out = json_({ ok: false, error: 'Wrong admin password (ADMIN_KEY in Code.gs must match NUKE_PASS in config.js)' });
      else if (d.action === 'list') out = json_(list_());
      else if (d.action === 'delete') { out = json_(delete_(String(d.id || ''))); run = true; forceRun = true; }
      else { out = json_(deleteAll_()); run = true; forceRun = true; }
    }
    else if (d.action === 'setslots') {
      if (String(d.key || '') !== ADMIN_KEY) out = json_({ ok: false, error: 'Wrong admin password (ADMIN_KEY in Code.gs must match NUKE_PASS in config.js)' });
      else out = json_(setSlots_(d));
    }
    else if (d.action === 'checkin') {
      var s = tab_(MASTER, MHEAD), v = s.getDataRange().getValues();
      out = json_({ ok: false });
      for (var i = 1; i < v.length; i++) if (v[i][0] === d.id) { s.getRange(i + 1, CHECKED_COL).setValue(new Date()); out = json_({ ok: true }); break; }
    }
    else out = json_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    out = json_({ ok: false, error: 'Server error: ' + err.message });
  } finally {
    lock.releaseLock();
  }
  /* PASS MAIL: sent immediately (before anything slow), result saved in the Mail Status column */
  if (PENDING_MAIL) {
    var pm = PENDING_MAIL; PENDING_MAIL = null;
    var res = sendPass_(pm.email, pm.id, pm.name, pm.cc, pm.evs, pm.total, pm.passUrl);
    try { setMailStatus_(pm.id, res === 'sent' ? 'sent' : 'retry 0: ' + res); } catch (e3) {}
  }
  /* if setup() was never re-run (no background trigger), do the slow part right here so nothing is lost */
  /* ALWAYS update the event sheets + summary right now, so the sheets are filled the moment someone confirms (the 1-minute trigger stays as a safety net) */
  if (run) { INLINE_RUN = true; try { processQueue(); } catch (e2) {} INLINE_RUN = false; }
  return out;
}

function doGet(e) {
  var p = (e && e.parameter) || {}, s = tab_(MASTER, MHEAD);
  if (p.action === 'stats') return json_({ ok: true, count: Math.max(0, s.getLastRow() - 1) });
  if (p.action === 'slots') return json_(slots_());
  if (p.action === 'mypass') {
    /* participant gets their pass back with Gmail + mobile number (both must match) */
    var em = String(p.email || '').trim().toLowerCase(), ph = String(p.phone || '').replace(/\D/g, '').slice(-10), out = [];
    if (!em || ph.length !== 10) return json_({ ok: false, error: 'Enter your Gmail and 10-digit mobile number.' });
    var mv = s.getDataRange().getValues();
    for (var j = 1; j < mv.length; j++) {
      if (String(mv[j][EMAIL_COL - 1] || '').trim().toLowerCase() === em && String(mv[j][4]).replace(/\D/g, '').slice(-10) === ph)
        out.push({ id: String(mv[j][0]), name: String(mv[j][2]), cc: String(mv[j][3]), college: String(mv[j][5]), events: String(mv[j][6]), fee: mv[j][7], checkedIn: mv[j][CHECKED_COL - 1] ? 'yes' : '' });
    }
    return json_(out.length ? { ok: true, passes: out } : { ok: false, error: 'No registration found for this Gmail and mobile number. Check both and try again.' });
  }
  if (p.action === 'alive') {
    /* which of these Reg IDs still exist? (used by the website to drop deleted passes instantly) */
    var want = String(p.ids || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 30), al = [];
    var last = s.getLastRow();
    if (last > 1) {
      var have = {};
      s.getRange(2, 1, last - 1, 1).getValues().forEach(function (r) { have[String(r[0])] = 1; });
      want.forEach(function (x) { if (have[x]) al.push(x); });
    }
    return json_({ ok: true, alive: al });
  }
  if (p.action === 'resend') {
    /* participant did not get the mail: send all passes of this Gmail + mobile again (once every 2 minutes) */
    var rem = String(p.email || '').trim().toLowerCase(), rph = String(p.phone || '').replace(/\D/g, '').slice(-10);
    if (!rem || rph.length !== 10) return json_({ ok: false, error: 'Enter your Gmail and 10-digit mobile number.' });
    var cache = CacheService.getScriptCache(), ck = 'rs:' + rem;
    if (cache.get(ck)) return json_({ ok: false, error: 'Pass was just sent. Wait 2 minutes, then check Inbox, Spam and Promotions.' });
    var rv = s.getDataRange().getValues(), sent = 0, why = '', base = passBase_();
    for (var q = 1; q < rv.length && sent < 6; q++) {
      if (String(rv[q][EMAIL_COL - 1] || '').trim().toLowerCase() !== rem || String(rv[q][4]).replace(/\D/g, '').slice(-10) !== rph) continue;
      var rr = sendPass_(rem, String(rv[q][0]), String(rv[q][2]), String(rv[q][3]), String(rv[q][6]).split(', '), rv[q][7], base ? base + rv[q][0] : '');
      if (rr === 'sent') sent++; else { why = rr; break; }
    }
    if (sent) cache.put(ck, '1', 120);
    return json_(sent ? { ok: true, sent: sent } : { ok: false, error: why ? 'Mail could not be sent now (' + why + '). Team Mridang has been notified.' : 'No registration found for this Gmail and mobile number.' });
  }
  if (p.action === 'find') {
    var v = s.getDataRange().getValues();
    for (var i = 1; i < v.length; i++) if (v[i][0] === p.id) return json_({ ok: true, name: String(v[i][2]), college: String(v[i][5]), events: String(v[i][6]), fee: v[i][7], checkedIn: v[i][CHECKED_COL - 1] ? String(v[i][CHECKED_COL - 1]) : '' });
    return json_({ ok: false });
  }
  return json_({ ok: true });
}
