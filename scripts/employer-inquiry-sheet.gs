/**
 * Google Apps Script: receives employer inquiries from globalparo.com/what-we-do/employers
 * and appends them to the "Employer Inquiries - Landing Page (globalparo.com)" sheet.
 *
 * Setup (once):
 * 1. Open the spreadsheet, then Extensions > Apps Script. Paste this file over Code.gs and save.
 * 2. Deploy > New deployment > type "Web app".
 *    Execute as: Me. Who has access: Anyone. Click Deploy and allow access.
 * 3. Copy the Web app URL (ends with /exec) into SHEET_WEBHOOK_URL in
 *    src/pages/WhatWeDoForEmployers.tsx.
 */
var SHEET_ID = "1hB48QUu1H5FlUWS3anrbSBQ94EvzhQ9ijpRqaalkwuQ";

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var d = JSON.parse(e.postData.contents || "{}");
    var sheet = SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
    var clean = function (v) {
      v = String(v == null ? "" : v).slice(0, 2000);
      // stop values from being read as spreadsheet formulas
      return /^[=+\-@]/.test(v) ? "'" + v : v;
    };
    sheet.appendRow([
      new Date(),
      clean(d.contact_name),
      clean(d.title),
      clean(d.institution_name),
      clean(d.institutional_email),
      clean(d.contact_mobile),
      clean(d.nurse_type),
      clean(d.headcount),
      clean(d.notes),
      clean(d.page),
    ]);
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

// Run once from the editor to grant access to the sheet.
function authorize() {
  SpreadsheetApp.openById(SHEET_ID).getName();
}
