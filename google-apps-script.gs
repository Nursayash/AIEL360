/**
 * AIEL 360: сайттағы өтінімді осы Google кестеге жазады.
 * Орнату қадамдары НҰСҚАУЛЫҚ.md файлында.
 */
const SHEET_NAME = 'Өтінімдер';

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.website) return reply({ ok: true }); // спам-бот

    const name = clean(data.name, 100);
    const phone = clean(data.phone, 20);
    const city = clean(data.city, 60);
    if (name.length < 2 || !/^\+[1-9]\d{9,14}$/.test(phone)) {
      return reply({ ok: false, error: 'invalid' });
    }

    lock.waitLock(15000);
    const sheet = getSheet();
    const last = sheet.getLastRow();
    // Бір адам қайта басса, екінші рет жазылмайды
    const exists = last > 1 && sheet.getRange(2, 2, last - 1, 2).getDisplayValues()
      .some(function (r) { return r[0] === name && r[1] === phone; });
    if (!exists) {
      // Мәтін пішімі: "=" не "+" белгісінен басталған мән формулаға айналмайды
      const row = sheet.getRange(last + 1, 1, 1, 4);
      row.setNumberFormats([['dd.MM.yyyy HH:mm', '@', '@', '@']]);
      row.setValues([[new Date(), name, phone, city]]);
      SpreadsheetApp.flush();
    }
    return reply({ ok: true });
  } catch (err) {
    console.error(err);
    return reply({ ok: false, error: 'server' });
  } finally {
    lock.releaseLock();
  }
}

function getSheet() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(SHEET_NAME);
    sheet.getRange(1, 1, 1, 4).setValues([['Уақыты', 'Аты-жөні', 'WhatsApp', 'Қаласы']]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function clean(value, max) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
