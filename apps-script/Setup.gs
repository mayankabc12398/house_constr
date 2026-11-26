/**
 * One-time sheet builder for the House Construction Budget Tracker.
 *
 * Add this as a second file (Setup.gs) in the same Apps Script project as Code.gs,
 * then pick "setupSheet" in the toolbar and click Run. Or reload the sheet and use
 * the menu "🏠 Budget Tracker → Set up / repair sheet". Safe to run again anytime.
 *
 * Works on:
 *   • your existing sheet: keeps every entry and your budget, only adds formatting, dropdowns, Summary tab
 *   • a brand-new blank Google Sheet: builds the full layout from scratch
 *
 * Uses FIRST_ROW, NUM_COLS, BUDGET_CELL, getSheet_(), readBlock_() from Code.gs.
 */

const CATEGORY_LIST = [
  'Labour', 'Sand & Gravel', 'Steel / Sariya', 'Cement & Bricks', 'Plumbing',
  'Electrical', 'Paint', 'Wood / Doors', 'Tiles & Marble', 'Other',
];
// pastel fill / text color per category (same as the app)
const CATEGORY_COLORS = {
  'Labour': ['#ffe4d6', '#c25e33'],
  'Sand & Gravel': ['#fff1c9', '#a07a12'],
  'Steel / Sariya': ['#dcedff', '#2f6ea8'],
  'Cement & Bricks': ['#ffdfe8', '#b2466b'],
  'Plumbing': ['#d7f3e6', '#2c8a63'],
  'Electrical': ['#e9e0ff', '#6b4fc4'],
  'Paint': ['#f6dcf4', '#9c3f96'],
  'Wood / Doors': ['#f1e3d3', '#8a5a2b'],
  'Tiles & Marble': ['#d6f1f5', '#2a7f8c'],
  'Other': ['#e8ebf0', '#55607a'],
};
const MODE_LIST = ['UPI', 'नकद', 'Bank Transfer', 'Cheque'];
const HEADERS = ['S.No', 'Date', 'Item', 'Category', 'Quantity', 'Amount (₹)', 'Paid To', 'Payment Mode', 'Notes'];
// Indian digit grouping: ₹1,23,45,678
const INR_FORMAT = '[>=10000000]"₹"##\\,##\\,##\\,##0;[>=100000]"₹"##\\,##\\,##0;"₹"##,##0';
const INR_FORMAT_SIGNED = '[>=10000000]"₹"##\\,##\\,##\\,##0;[<0]"-₹"##,##0;"₹"##,##0';

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🏠 Budget Tracker')
    .addItem('Set up / repair sheet', 'setupSheet')
    .addToUi();
}

function setupSheet() {
  const ss = getSS_();
  const sh = getSheet_();
  const sheetName = sh.getName();

  // ---------- 1. Layout (only fills blanks; never overwrites your values) ----------
  setIfBlank_(sh.getRange('A1'), '🏠 House Construction Budget Tracker');
  setIfBlank_(sh.getRange('A2'), 'Total Budget (₹)');
  setIfBlank_(sh.getRange('C2'), '← type your total budget here');
  setIfBlank_(sh.getRange('D2'), 'Total Spent (₹)');
  setIfBlank_(sh.getRange('G2'), 'Remaining (₹)');
  sh.getRange(4, 1, 1, NUM_COLS).setValues([HEADERS]);

  // total row directly under the entries + summary formulas in row 2
  const n = readBlock_(sh).length;
  const totalRow = FIRST_ROW + n;
  // E2: counts only real entries (Item filled), so it never double-counts the total row and needs no range updates
  if (!sh.getRange('E2').getFormula() && sh.getRange('E2').getValue() === '') {
    sh.getRange('E2').setFormula('=SUMIFS(F' + FIRST_ROW + ':F,C' + FIRST_ROW + ':C,"<>")');
  }
  if (!sh.getRange('H2').getFormula() && sh.getRange('H2').getValue() === '') {
    sh.getRange('H2').setFormula('=B2-E2');
  }
  if (n > 0) {
    const totalCell = sh.getRange(totalRow, 6);
    if (!totalCell.getFormula() && totalCell.getValue() === '') {
      totalCell.setFormula('=SUM(F' + FIRST_ROW + ':F' + (totalRow - 1) + ')');
    }
    setIfBlank_(sh.getRange(totalRow, 5), 'TOTAL');
    sh.getRange(totalRow, 5).setFontWeight('bold').setHorizontalAlignment('right');
    sh.getRange(totalRow, 5, 1, 2).setBackground('#efe8ff').setFontWeight('bold');
  }

  // ---------- 2. Look & feel ----------
  const maxRows = sh.getMaxRows();
  if (maxRows < 300) sh.insertRowsAfter(maxRows, 300 - maxRows);

  sh.setHiddenGridlines(true);
  sh.getRange(1, 1, sh.getMaxRows(), NUM_COLS).setFontFamily('Poppins').setVerticalAlignment('middle');
  sh.getRange('A1').setFontSize(16).setFontWeight('bold').setFontColor('#3a2a4a');
  sh.setRowHeight(1, 40);
  sh.setRowHeight(2, 34);
  sh.setRowHeight(4, 34);

  // row 2 summary "cards"
  sh.getRange('A2').setBackground('#e9e0ff').setFontColor('#6b4fc4').setFontWeight('bold');
  sh.getRange('B2').setBackground('#e9e0ff').setFontColor('#3a2a4a').setFontWeight('bold').setFontSize(12).setNumberFormat(INR_FORMAT);
  sh.getRange('C2').setFontColor('#8a8599').setFontStyle('italic').setFontSize(9);
  sh.getRange('D2').setBackground('#ffe4d6').setFontColor('#c25e33').setFontWeight('bold');
  sh.getRange('E2').setBackground('#ffe4d6').setFontColor('#3a2a4a').setFontWeight('bold').setFontSize(12).setNumberFormat(INR_FORMAT);
  sh.getRange('G2').setBackground('#d7f3e6').setFontColor('#2c8a63').setFontWeight('bold');
  sh.getRange('H2').setBackground('#d7f3e6').setFontColor('#3a2a4a').setFontWeight('bold').setFontSize(12).setNumberFormat(INR_FORMAT_SIGNED);

  // header row
  sh.getRange(4, 1, 1, NUM_COLS)
    .setBackground('#b9a5f3').setFontColor('#ffffff').setFontWeight('bold')
    .setHorizontalAlignment('center').setWrap(true);
  sh.setFrozenRows(4);

  // column formats & widths
  const widths = [52, 100, 170, 140, 80, 110, 150, 120, 260];
  widths.forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  sh.getRange(FIRST_ROW, 1, sh.getMaxRows() - FIRST_ROW + 1, 1).setHorizontalAlignment('center').setFontColor('#8a8599');
  sh.getRange(FIRST_ROW, 2, sh.getMaxRows() - FIRST_ROW + 1, 1).setNumberFormat('dd/mm/yyyy').setHorizontalAlignment('center');
  sh.getRange(FIRST_ROW, 5, sh.getMaxRows() - FIRST_ROW + 1, 1).setHorizontalAlignment('center');
  sh.getRange(FIRST_ROW, 6, sh.getMaxRows() - FIRST_ROW + 1, 1).setNumberFormat(INR_FORMAT).setFontWeight('bold');
  sh.getRange(FIRST_ROW, 8, sh.getMaxRows() - FIRST_ROW + 1, 1).setHorizontalAlignment('center');
  sh.getRange(FIRST_ROW, 9, sh.getMaxRows() - FIRST_ROW + 1, 1).setWrap(true).setFontColor('#6b6680');

  // soft row stripes on the entry rows
  // header + entries + total row, so rows the app inserts above the total stay inside the stripes
  sh.getBandings().forEach(function (b) { b.remove(); });
  const band = sh.getRange(4, 1, n + 2, NUM_COLS).applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, true, false);
  band.setHeaderRowColor('#b9a5f3').setFirstRowColor('#ffffff').setSecondRowColor('#fbf8ff');

  // ---------- 3. Lists tab (source for dropdowns) ----------
  const lists = getOrCreateTab_(ss, 'Lists');
  lists.clear();
  lists.getRange('A1:B1').setValues([['Categories', 'Payment Modes']])
    .setFontWeight('bold').setBackground('#b9a5f3').setFontColor('#ffffff');
  lists.getRange(2, 1, CATEGORY_LIST.length, 1).setValues(CATEGORY_LIST.map(function (c) { return [c]; }));
  lists.getRange(2, 2, MODE_LIST.length, 1).setValues(MODE_LIST.map(function (m) { return [m]; }));
  lists.getRange('D1').setValue('Add new categories below the list in column A. They appear in the dropdown and in the app.')
    .setFontColor('#8a8599').setFontStyle('italic');
  lists.setColumnWidth(1, 170); lists.setColumnWidth(2, 140);
  lists.setFrozenRows(1);

  // ---------- 4. Dropdowns & checks (warn only: odd values are flagged, never blocked) ----------
  const rows = sh.getMaxRows() - FIRST_ROW + 1;
  sh.getRange(FIRST_ROW, 4, rows, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInRange(lists.getRange('A2:A60'), true)
      .setAllowInvalid(true).setHelpText('Pick a category from the list (Lists tab).').build());
  sh.getRange(FIRST_ROW, 8, rows, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInRange(lists.getRange('B2:B20'), true)
      .setAllowInvalid(true).setHelpText('UPI, नकद, Bank Transfer or Cheque').build());
  sh.getRange(FIRST_ROW, 2, rows, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireDate()
      .setAllowInvalid(true).setHelpText('Date as DD/MM/YYYY').build());
  sh.getRange(FIRST_ROW, 6, rows, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireNumberGreaterThanOrEqualTo(0)
      .setAllowInvalid(true).setHelpText('Amount in ₹, numbers only (e.g. 10000)').build());
  sh.getRange('B2').setDataValidation(
    SpreadsheetApp.newDataValidation().requireNumberGreaterThanOrEqualTo(0)
      .setAllowInvalid(false).setHelpText('Total budget in ₹ (numbers only)').build());

  // ---------- 5. Pastel colors per category + over-budget warning ----------
  const catRange = sh.getRange(FIRST_ROW, 4, rows, 1);
  const rules = sh.getConditionalFormatRules().filter(function (r) {
    // drop rules this script made before, keep the user's own
    return !r.getRanges().some(function (rg) {
      return (rg.getColumn() === 4 && rg.getRow() === FIRST_ROW) || rg.getA1Notation() === 'H2';
    });
  });
  Object.keys(CATEGORY_COLORS).forEach(function (k) {
    rules.push(SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo(k)
      .setBackground(CATEGORY_COLORS[k][0]).setFontColor(CATEGORY_COLORS[k][1])
      .setRanges([catRange]).build());
  });
  rules.push(SpreadsheetApp.newConditionalFormatRule()
    .whenNumberLessThan(0).setBackground('#ffdad6').setFontColor('#b3261e')
    .setRanges([sh.getRange('H2')]).build());
  sh.setConditionalFormatRules(rules);

  // ---------- 6. Summary tab (live formulas) ----------
  buildSummary_(ss, sheetName);

  // keep the data tab first, because the app reads the first tab
  ss.setActiveSheet(sh);
  ss.moveActiveSheet(1);

  SpreadsheetApp.flush();
  try { SpreadsheetApp.getUi().alert('✅ Sheet is ready. Entries: ' + n); } catch (e) { /* run from editor without UI */ }
}

function buildSummary_(ss, sheetName) {
  const sum = getOrCreateTab_(ss, 'Summary');
  sum.clear();
  sum.getConditionalFormatRules && sum.setConditionalFormatRules([]);
  sum.setHiddenGridlines(true);
  const q = "'" + sheetName.replace(/'/g, "''") + "'!";
  const R = FIRST_ROW;

  sum.getRange('A1').setValue('📊 Budget Summary').setFontSize(16).setFontWeight('bold').setFontColor('#3a2a4a');

  // key numbers
  sum.getRange('A3:B6').setValues([
    ['Total Budget', ''], ['Total Spent', ''], ['Remaining', ''], ['% Used', ''],
  ]);
  sum.getRange('B3').setFormula('=' + q + 'B2');
  sum.getRange('B4').setFormula('=SUMIFS(' + q + 'F' + R + ':F,' + q + 'C' + R + ':C,"<>")');
  sum.getRange('B5').setFormula('=B3-B4');
  sum.getRange('B6').setFormula('=IF(B3>0,B4/B3,"")');
  sum.getRange('B3:B5').setNumberFormat(INR_FORMAT_SIGNED);
  sum.getRange('B6').setNumberFormat('0.0%');
  sum.getRange('A3:A6').setFontWeight('bold').setFontColor('#6b4fc4');
  sum.getRange('A3:B6').setBackground('#f4efff');
  sum.getRange('B3:B6').setFontWeight('bold').setHorizontalAlignment('right');

  // by category
  sum.getRange('A8:C8').setValues([['Category', 'Spent (₹)', 'Share']]);
  sum.getRange('A9').setFormula(
    '=QUERY({' + q + 'D' + R + ':D,' + q + 'F' + R + ':F,' + q + 'C' + R + ':C},' +
    '"select Col1, sum(Col2) where Col3 is not null group by Col1 order by sum(Col2) desc label sum(Col2) \'\'",0)');
  sum.getRange('C9').setFormula('=ARRAYFORMULA(IF(A9:A30="",,B9:B30/$B$4))');
  sum.getRange('B9:B30').setNumberFormat(INR_FORMAT);
  sum.getRange('C9:C30').setNumberFormat('0.0%');

  // by payee
  sum.getRange('E8:G8').setValues([['Paid To', 'Paid (₹)', 'Payments']]);
  sum.getRange('E9').setFormula(
    '=QUERY({' + q + 'G' + R + ':G,' + q + 'F' + R + ':F,' + q + 'C' + R + ':C},' +
    '"select Col1, sum(Col2), count(Col2) where Col3 is not null group by Col1 order by sum(Col2) desc label sum(Col2) \'\', count(Col2) \'\'",0)');
  sum.getRange('F9:F60').setNumberFormat(INR_FORMAT);
  sum.getRange('G9:G60').setHorizontalAlignment('center');

  // by month (works for real dates and for DD/MM/YYYY text)
  sum.getRange('I8:J8').setValues([['Month', 'Spent (₹)']]);
  sum.getRange('I9').setFormula(
    '=QUERY({ARRAYFORMULA(IF(' + q + 'C' + R + ':C="",,IF(ISNUMBER(' + q + 'B' + R + ':B),TEXT(' + q + 'B' + R + ':B,"yyyy-mm"),' +
    'RIGHT(' + q + 'B' + R + ':B,4)&"-"&MID(' + q + 'B' + R + ':B,4,2)))),' + q + 'F' + R + ':F},' +
    '"select Col1, sum(Col2) where Col1 is not null group by Col1 order by Col1 label sum(Col2) \'\'",0)');
  sum.getRange('J9:J60').setNumberFormat(INR_FORMAT);

  // by payment mode
  sum.getRange('L8:M8').setValues([['Payment Mode', 'Amount (₹)']]);
  sum.getRange('L9').setFormula(
    '=QUERY({' + q + 'H' + R + ':H,' + q + 'F' + R + ':F,' + q + 'C' + R + ':C},' +
    '"select Col1, sum(Col2) where Col3 is not null group by Col1 order by sum(Col2) desc label sum(Col2) \'\'",0)');
  sum.getRange('M9:M30').setNumberFormat(INR_FORMAT);

  // header styling
  [['A8:C8', '#ffdfe8', '#b2466b'], ['E8:G8', '#dcedff', '#2f6ea8'], ['I8:J8', '#d7f3e6', '#2c8a63'], ['L8:M8', '#fff1c9', '#a07a12']]
    .forEach(function (h) {
      sum.getRange(h[0]).setBackground(h[1]).setFontColor(h[2]).setFontWeight('bold');
    });
  sum.getRange('A1:M60').setFontFamily('Poppins');
  [150, 110, 70, 20, 160, 110, 80, 20, 90, 110, 20, 130, 110].forEach(function (w, i) { sum.setColumnWidth(i + 1, w); });
  sum.setFrozenRows(8);
}

/**
 * OPTIONAL: copy all entries + budget from your old sheet into this one.
 * Run once, after setupSheet. Skips if this sheet already has entries (no duplicates).
 */
const OLD_SHEET_ID = '1GmVjojgqTcNAGPMg6VBcIRH0mCx1RFcobqfikVXKF9M';

function importOldEntries() {
  const sh = getSheet_();
  if (readBlock_(sh).length) {
    try { SpreadsheetApp.getUi().alert('This sheet already has entries, so nothing was imported.'); } catch (e) {}
    return;
  }
  const old = SpreadsheetApp.openById(OLD_SHEET_ID).getSheets()[0];
  const oldRows = readBlock_(old);
  if (oldRows.length) {
    sh.insertRowsBefore(FIRST_ROW, oldRows.length);
    oldRows.forEach(function (r, i) { r[0] = i + 1; });
    sh.getRange(FIRST_ROW, 1, oldRows.length, NUM_COLS).setValues(oldRows);
  }
  const oldBudget = old.getRange(BUDGET_CELL).getValue();
  if (oldBudget !== '' && sh.getRange(BUDGET_CELL).getValue() === '') sh.getRange(BUDGET_CELL).setValue(oldBudget);
  setupSheet(); // re-apply formatting, total row and stripes around the imported rows
  try { SpreadsheetApp.getUi().alert('✅ Imported ' + oldRows.length + ' entries.'); } catch (e) {}
}

function getOrCreateTab_(ss, name) {
  return ss.getSheetByName(name) || ss.insertSheet(name, ss.getSheets().length);
}

function setIfBlank_(range, value) {
  if (range.getValue() === '' && !range.getFormula()) range.setValue(value);
}
