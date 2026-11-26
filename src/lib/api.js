import { toISO } from './format';

export const SHEET_ID = import.meta.env.VITE_SHEET_ID || '1CrknByZIGf2-UIOxa5qVd-gni6j20P14KKxYxyYPUOU';
export const SHEET_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit`;
const FIRST_ROW = 5;

export function getScriptUrl() {
  return (localStorage.getItem('scriptUrl') || import.meta.env.VITE_SCRIPT_URL || '').trim();
}

export function setScriptUrl(url) {
  localStorage.setItem('scriptUrl', (url || '').trim());
}

/**
 * One-tap connect: opening  https://site/#connect=<encoded /exec URL>  saves the URL on this device.
 * The part after # is never sent to the server, and is wiped from the address bar right away.
 */
export function consumeConnectLink() {
  const m = window.location.hash.match(/^#connect=(.+)$/);
  if (!m) return false;
  const url = decodeURIComponent(m[1]).trim();
  history.replaceState(null, '', window.location.pathname + window.location.search);
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) return false;
  setScriptUrl(url);
  return true;
}

function normalize(list) {
  return list
    .map((e) => ({
      ...e,
      id: `${e.row}-${e.sno}`,
      date: toISO(e.date),
      amount: Number(e.amount) || 0,
      quantity: e.quantity === '' || e.quantity === null ? '' : e.quantity,
    }))
    // real entries have S.No or Item; skips the SUM/total row under the data
    .filter((e) => String(e.item || '').trim() || String(e.sno ?? '').trim());
}

/* ---------- Read-only fallback: public gviz CSV (works when sheet is shared "Anyone with link") ---------- */

function parseCSV(text) {
  const rows = [];
  let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (c !== '\r') cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

const gviz = (range) =>
  `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&gid=0&headers=0&range=${range}&_=${Date.now()}`;

async function readPublic() {
  const [dataRes, budgetRes] = await Promise.all([fetch(gviz('A5:I')), fetch(gviz('B2'))]);
  if (!dataRes.ok) throw new Error('Sheet not reachable');
  const all = parseCSV(await dataRes.text());
  const end = all.findIndex((r) => !(String(r[0] || '').trim() || String(r[2] || '').trim()));
  const rows = end === -1 ? all : all.slice(0, end);
  const budgetTxt = budgetRes.ok ? parseCSV(await budgetRes.text())?.[0]?.[0] : '';
  const budget = Number(String(budgetTxt || '').replace(/[₹,\s]/g, '')) || 0;
  const expenses = rows.map((r, i) => ({
    row: FIRST_ROW + i,
    sno: r[0],
    date: r[1],
    item: (r[2] || '').trim(),
    category: (r[3] || '').trim(),
    quantity: r[4] === '' ? '' : Number(r[4]) || r[4],
    amount: Number(String(r[5] || '').replace(/[₹,\s]/g, '')) || 0,
    paidTo: (r[6] || '').trim(),
    mode: (r[7] || '').trim(),
    notes: (r[8] || '').trim(),
  }));
  return { budget, expenses: normalize(expenses) };
}

/* ---------- Apps Script (full CRUD) ---------- */

async function callScript(payload) {
  const url = getScriptUrl();
  const res = payload
    ? await fetch(url, {
        method: 'POST',
        // text/plain avoids a CORS preflight, which Apps Script can't answer
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      })
    : await fetch(`${url}?_=${Date.now()}`);
  if (!res.ok) throw new Error(`Server error ${res.status}`);
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || 'Request failed');
  return { budget: Number(json.budget) || 0, expenses: normalize(json.expenses || []) };
}

export async function fetchAll() {
  if (getScriptUrl()) {
    try {
      return { ...(await callScript()), canEdit: true };
    } catch (err) {
      console.warn('Apps Script failed, falling back to public read', err);
      return { ...(await readPublic()), canEdit: false, scriptError: err.message };
    }
  }
  return { ...(await readPublic()), canEdit: false };
}

export const addExpense = (data) => callScript({ action: 'add', data });
export const updateExpense = (data) => callScript({ action: 'update', data });
export const deleteExpense = (data) => callScript({ action: 'delete', data: { row: data.row, sno: data.sno } });
export const saveBudget = (budget) => callScript({ action: 'setBudget', data: { budget } });
