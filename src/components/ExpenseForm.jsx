import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BottomSheet, CategoryIcon } from './ui';
import { CATEGORIES, MODES, normalizeMode } from '../lib/categories';
import { rupeeExact, todayISO } from '../lib/format';
import { useApp } from '../store';

const empty = () => ({ date: todayISO(), item: '', category: 'Labour', quantity: '', amount: '', paidTo: '', mode: 'UPI', notes: '' });

// Cash is written as "नकद" to match the existing sheet entries
const MODE_TO_SHEET = { Cash: 'नकद', UPI: 'UPI', Bank: 'Bank Transfer', Cheque: 'Cheque' };

export default function ExpenseForm({ open, editing, onClose }) {
  const { t, lang, actions, busy, data } = useApp();
  const [f, setF] = useState(empty);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTouched(false);
    setF(editing ? { ...empty(), ...editing, mode: normalizeMode(editing.mode) || 'UPI', amount: String(editing.amount ?? '') } : empty());
  }, [open, editing]);

  const set = (k) => (ev) => setF((p) => ({ ...p, [k]: ev.target ? ev.target.value : ev }));

  // categories: defaults + anything already used in sheet
  const cats = useMemo(() => {
    const keys = CATEGORIES.map((c) => c.key);
    data.expenses.forEach((e) => e.category && !keys.includes(e.category) && keys.push(e.category));
    return keys;
  }, [data.expenses]);

  const payees = useMemo(
    () => [...new Set(data.expenses.map((e) => e.paidTo).filter(Boolean))].sort(),
    [data.expenses]
  );

  const amount = Number(f.amount);
  const qty = Number(f.quantity);
  const errors = { item: !f.item.trim(), amount: !(amount > 0), date: !f.date };
  const invalid = Object.values(errors).some(Boolean);

  const submit = async (ev) => {
    ev?.preventDefault();
    setTouched(true);
    if (invalid || busy) return;
    const payload = {
      ...f,
      item: f.item.trim(),
      paidTo: f.paidTo.trim(),
      notes: f.notes.trim(),
      amount,
      quantity: f.quantity === '' ? '' : Number(f.quantity) || f.quantity,
      mode: MODE_TO_SHEET[f.mode] || f.mode,
    };
    const ok = editing ? await actions.update(payload) : await actions.add(payload);
    if (ok) onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={editing ? t('editExpense') : t('addExpense')}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" onClick={submit} disabled={busy}>
            {busy ? <><span className="spinner" /> {t('saving')}</> : t('save')}
          </button>
        </>
      }
    >
      <form className="form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="f-item">{t('item')} *</label>
          <input id="f-item" value={f.item} onChange={set('item')} placeholder={t('itemPh')} autoComplete="off"
            className={touched && errors.item ? 'err' : ''} />
        </div>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="f-amt">{t('amount')} *</label>
            <input id="f-amt" inputMode="decimal" type="number" min="0" step="any" value={f.amount} onChange={set('amount')}
              placeholder="0" className={`amount-input ${touched && errors.amount ? 'err' : ''}`} />
          </div>
          <div className="field">
            <label htmlFor="f-qty">{t('quantity')}</label>
            <input id="f-qty" inputMode="decimal" type="number" min="0" step="any" value={f.quantity} onChange={set('quantity')} placeholder="—" />
          </div>
        </div>
        {amount > 0 && qty > 0 && (
          <motion.p className="hint-rate" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>
            ≈ {rupeeExact(amount / qty)} {t('perUnit')}
          </motion.p>
        )}

        <div className="field">
          <label>{t('category')}</label>
          <div className="cat-picker">
            {cats.map((k) => {
              const c = CATEGORIES.find((x) => x.key === k);
              const active = f.category === k;
              return (
                <motion.button
                  type="button"
                  key={k}
                  whileTap={{ scale: 0.92 }}
                  className={`cat-opt ${active ? 'active' : ''}`}
                  style={c ? { '--cbg': c.bg, '--cfg': c.fg } : undefined}
                  onClick={() => setF((p) => ({ ...p, category: k }))}
                >
                  <CategoryIcon category={k} size={34} />
                  <span>{lang === 'hi' && c ? c.hi : k}</span>
                </motion.button>
              );
            })}
          </div>
        </div>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="f-date">{t('date')} *</label>
            <input id="f-date" type="date" value={f.date} onChange={set('date')} className={touched && errors.date ? 'err' : ''} />
          </div>
          <div className="field">
            <label htmlFor="f-paid">{t('paidTo')}</label>
            <input id="f-paid" list="payee-list" value={f.paidTo} onChange={set('paidTo')} placeholder={t('paidToPh')} autoComplete="off" />
            <datalist id="payee-list">{payees.map((p) => <option key={p} value={p} />)}</datalist>
          </div>
        </div>

        <div className="field">
          <label>{t('mode')}</label>
          <div className="seg">
            {MODES.map((m) => (
              <button type="button" key={m.key} className={`seg-btn ${f.mode === m.key ? 'active' : ''}`}
                style={{ '--cbg': m.bg, '--cfg': m.fg }} onClick={() => setF((p) => ({ ...p, mode: m.key }))}>
                {lang === 'hi' ? m.hi : m.key}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label htmlFor="f-notes">{t('notes')}</label>
          <textarea id="f-notes" rows={2} value={f.notes} onChange={set('notes')} placeholder={t('notesPh')} />
        </div>
        {touched && invalid && <p className="form-err">{t('required')}: {Object.keys(errors).filter((k) => errors[k]).map((k) => t(k === 'amount' ? 'amount' : k)).join(', ')}</p>}
        <button type="submit" hidden />
      </form>
    </BottomSheet>
  );
}
