/**
 * House Construction Budget Tracker — Google Apps Script backend.
 *
 * Sheet layout expected (first tab, or set SHEET_NAME):
 *   Row 2 : B2 = Total Budget (₹)   (E2 / H2 formulas are never touched)
 *   Row 4 : S.No | Date | Item | Category | Quantity | Amount (₹) | Paid To | Payment Mode | Notes
 *   Row 5+: data
 *
 * Deploy: Extensions → Apps Script → paste this file → Deploy → New deployment
 *         → type "Web app" → Execute as: Me → Who has access: Anyone → Deploy.
 *         Copy the /exec URL into the app (Settings) or .env (VITE_SCRIPT_URL).
 */

const SHEET_NAME = '';      // blank = first tab
const BUDGET_CELL = 'B2';
const FIRST_ROW = 5;
const NUM_COLS = 9;
const TZ = Session.getScriptTimeZone();

const SPREADSHEET_ID = '1CrknByZIGf2-UIOxa5qVd-gni6j20P14KKxYxyYPUOU';

function getSS_() {
  return SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(SPREADSHEET_ID);
}

function getSheet_() {
  const ss = getSS_();
  return SHEET_NAME ? ss.getSheetByName(SHEET_NAME) : ss.getSheets()[0];
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function isEntry_(r) {
  // a real entry has an S.No or an Item. The total row under the data (only a SUM in col F) is not one.
  return String(r[0]).trim() !== '' || String(r[2]).trim() !== '';
}

/** Returns raw values of the contiguous entry rows starting at FIRST_ROW (stops at total row / blank row). */
function readBlock_(sh) {
  const max = sh.getMaxRows();
  if (max < FIRST_ROW) return [];
  const values = sh.getRange(FIRST_ROW, 1, max - FIRST_ROW + 1, NUM_COLS).getValues();
  const out = [];
  for (let i = 0; i < values.length; i++) {
    if (!isEntry_(values[i])) break;
    out.push(values[i]);
  }
  return out;
}

/**
 * After rows are added, keep =SUM(F5:Fxx) style formulas (total row under data, E2 "Total Spent")
 * covering exactly the entry rows. Only touches simple single-range SUM formulas on column F.
 */
function fixTotals_(sh) {
  const lastRow = FIRST_ROW + readBlock_(sh).length - 1;
  const cells = ['E2', 'F' + (lastRow + 1)];
  cells.forEach(function (a1) {
    const c = sh.getRange(a1);
    const f = c.getFormula();
    if (/^=\s*SUM\(\s*\$?F\$?\d+\s*:\s*\$?F\$?\d+\s*\)\s*$/i.test(f)) {
      c.setFormula('=SUM(F' + FIRST_ROW + ':F' + Math.max(lastRow, FIRST_ROW) + ')');
    }
  });
}

function fmtDate_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  const s = String(v || '').trim();
  const m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return s;
}

function toDate_(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : iso;
}

function num_(v) {
  if (v === '' || v === null || v === undefined) return '';
  const n = Number(String(v).replace(/[₹,\s]/g, ''));
  return isNaN(n) ? v : n;
}

function rowToObj_(r, i) {
  return {
    row: FIRST_ROW + i,
    sno: r[0],
    date: fmtDate_(r[1]),
    item: String(r[2] || '').trim(),
    category: String(r[3] || '').trim(),
    quantity: r[4] === '' ? '' : r[4],
    amount: Number(num_(r[5])) || 0,
    paidTo: String(r[6] || '').trim(),
    mode: String(r[7] || '').trim(),
    notes: String(r[8] || '').trim(),
  };
}

function objToRow_(o, sno) {
  return [
    sno,
    toDate_(o.date),
    o.item || '',
    o.category || '',
    num_(o.quantity),
    num_(o.amount),
    o.paidTo || '',
    o.mode || '',
    o.notes || '',
  ];
}

function list_() {
  const sh = getSheet_();
  const rows = readBlock_(sh);
  const budget = num_(sh.getRange(BUDGET_CELL).getValue());
  const expenses = rows
    .map(rowToObj_)
    .filter(function (e) { return e.item || e.sno; });
  return { ok: true, budget: Number(budget) || 0, expenses: expenses };
}

/** Find the actual sheet row for an entry: trust `row` if S.No matches, else search by S.No. */
function locate_(sh, row, sno) {
  const rows = readBlock_(sh);
  const idx = row - FIRST_ROW;
  if (idx >= 0 && idx < rows.length && String(rows[idx][0]) === String(sno)) return row;
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0]) === String(sno)) return FIRST_ROW + i;
  }
  throw new Error('Entry not found (it may have been changed in the sheet). Refresh and try again.');
}

function add_(data) {
  const sh = getSheet_();
  const rows = readBlock_(sh);
  let maxSno = 0;
  rows.forEach(function (r) { const n = Number(r[0]); if (n > maxSno) maxSno = n; });
  const target = FIRST_ROW + rows.length;
  if (rows.length) {
    // Insert a fresh row right under the last entry, so the total row below gets pushed down, not overwritten.
    sh.insertRowAfter(target - 1);
  } else if (!rowIsBlank_(sh, FIRST_ROW)) {
    // first entry but something sits in row 5 (e.g. an old total row): move it down
    sh.insertRowBefore(FIRST_ROW);
  }
  // (first entry into an empty row 5: write in place. Inserting there would shift every
  //  formula that starts at row 5, like E2 and the Summary tab, down to row 6.)
  sh.getRange(target, 1, 1, NUM_COLS).setValues([objToRow_(data, maxSno + 1)]);
  sh.getRange(target, 2).setNumberFormat('dd/mm/yyyy');
  if (!rows.length) addTotalRow_(sh, target + 1, target);
  fixTotals_(sh);
}

function rowIsBlank_(sh, r) {
  return sh.getRange(r, 1, 1, NUM_COLS).getValues()[0].every(function (v) { return v === '' || v === null; })
    && !sh.getRange(r, 1, 1, NUM_COLS).getFormulas()[0].some(String);
}

/** Total row under the entries (only if that row is empty). */
function addTotalRow_(sh, totalRow, lastEntryRow) {
  if (!rowIsBlank_(sh, totalRow)) return;
  sh.getRange(totalRow, 5).setValue('TOTAL').setFontWeight('bold').setHorizontalAlignment('right');
  sh.getRange(totalRow, 6).setFormula('=SUM(F' + FIRST_ROW + ':F' + lastEntryRow + ')').setFontWeight('bold');
  sh.getRange(totalRow, 5, 1, 2).setBackground('#efe8ff');
}

function update_(data) {
  const sh = getSheet_();
  const r = locate_(sh, Number(data.row), data.sno);
  sh.getRange(r, 1, 1, NUM_COLS).setValues([objToRow_(data, data.sno)]);
  sh.getRange(r, 2).setNumberFormat('dd/mm/yyyy');
}

/** Delete the real row (Sheets shrinks SUM ranges and moves the total row up itself), then renumber S.No. */
function delete_(data) {
  const sh = getSheet_();
  const r = locate_(sh, Number(data.row), data.sno);
  if (readBlock_(sh).length === 1) {
    // last entry: clear instead of deleting, so formulas starting at row 5 keep pointing at row 5
    sh.getRange(r, 1, 1, NUM_COLS).clearContent();
    sh.getRange(r + 1, 5, 1, 2).clearContent().setBackground(null); // its total row
    return;
  }
  sh.deleteRow(r);
  const n = readBlock_(sh).length;
  if (n) {
    const nums = [];
    for (let i = 1; i <= n; i++) nums.push([i]);
    sh.getRange(FIRST_ROW, 1, n, 1).setValues(nums);
  }
  fixTotals_(sh);
}

function setBudget_(data) {
  getSheet_().getRange(BUDGET_CELL).setValue(Number(data.budget) || 0);
}

function doGet(e) {
  try {
    const action = e && e.parameter && e.parameter.action;
    if (action === 'setup') setupSheet();            // build / repair layout (safe to repeat)
    if (action === 'import') importOldEntries();     // copy old sheet's entries (skips if entries exist)
    return json_(list_());
  }
  catch (err) { return json_({ ok: false, error: String(err.message || err) }); }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const data = body.data || {};
    switch (body.action) {
      case 'add': add_(data); break;
      case 'update': update_(data); break;
      case 'delete': delete_(data); break;
      case 'setBudget': setBudget_(data); break;
      default: throw new Error('Unknown action: ' + body.action);
    }
    SpreadsheetApp.flush();
    return json_(list_());
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}
