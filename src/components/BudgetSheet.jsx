import { useEffect, useState } from 'react';
import { BottomSheet } from './ui';
import { useApp } from '../store';
import { rupee } from '../lib/format';

const PRESETS = [1000000, 1500000, 2000000, 2500000, 3000000, 5000000];

export default function BudgetSheet({ open, onClose }) {
  const { t, totals, actions, busy } = useApp();
  const [v, setV] = useState('');
  useEffect(() => { if (open) setV(totals.budget ? String(totals.budget) : ''); }, [open, totals.budget]);

  const save = async () => {
    const n = Number(v);
    if (!(n >= 0)) return;
    if (await actions.setBudget(n)) onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('setBudget')}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" onClick={save} disabled={busy}>
            {busy ? <span className="spinner" /> : t('save')}
          </button>
        </>
      }
    >
      <div className="form">
        <div className="field">
          <label htmlFor="b-amt">{t('totalBudget')} (₹)</label>
          <input id="b-amt" type="number" inputMode="numeric" className="amount-input big" value={v}
            onChange={(e) => setV(e.target.value)} placeholder="0" autoFocus />
          {Number(v) > 0 && <p className="hint-rate">{rupee(Number(v))}</p>}
        </div>
        <div className="preset-row">
          {PRESETS.map((p) => (
            <button key={p} className="chip chip-btn" onClick={() => setV(String(p))}>
              {p >= 1e7 ? `₹${p / 1e7} Cr` : `₹${p / 1e5} L`}
            </button>
          ))}
        </div>
      </div>
    </BottomSheet>
  );
}
