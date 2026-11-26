import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { CategoryChip, EmptyState, Skeleton, rise, stagger } from '../components/ui';
import { useApp } from '../store';
import { initials, prettyDate, rupee } from '../lib/format';

const TONES = ['#ffe4d6', '#dcedff', '#d7f3e6', '#e9e0ff', '#ffdfe8', '#fff1c9', '#d6f1f5'];
const FG = ['#c25e33', '#2f6ea8', '#2c8a63', '#6b4fc4', '#b2466b', '#a07a12', '#2a7f8c'];

export default function Payees() {
  const { t, lang, data, status, totals } = useApp();
  const [open, setOpen] = useState(null);

  const payees = useMemo(() => {
    const m = new Map();
    data.expenses.forEach((e) => {
      const name = e.paidTo || '';
      const key = name.toLowerCase();
      if (!m.has(key)) m.set(key, { key, name, total: 0, items: [], cats: new Set() });
      const p = m.get(key);
      p.total += e.amount;
      p.items.push(e);
      p.cats.add(e.category);
    });
    return [...m.values()]
      .map((p) => ({ ...p, items: p.items.sort((a, b) => (b.date || '').localeCompare(a.date || '')) }))
      .sort((a, b) => b.total - a.total);
  }, [data.expenses]);

  if (status === 'loading') return <div className="page list">{[0, 1, 2, 3].map((i) => <Skeleton key={i} h={84} />)}</div>;
  if (!payees.length) return <div className="page"><EmptyState title={t('startTitle')} hint={t('startHint')} /></div>;

  return (
    <motion.div className="page list grid-cards" variants={stagger} initial="hidden" animate="show">
      {payees.map((p, i) => {
        const isOpen = open === p.key;
        const share = (p.total / (totals.spent || 1)) * 100;
        return (
          <motion.div key={p.key} className="card payee" variants={rise} layout>
            <button className="payee-head" onClick={() => setOpen(isOpen ? null : p.key)} aria-expanded={isOpen}>
              <span className="avatar" style={{ background: TONES[i % TONES.length], color: FG[i % FG.length] }}>
                {p.name ? initials(p.name) : '?'}
              </span>
              <div className="payee-main">
                <h4>{p.name || t('notSpecified')}</h4>
                <span className="muted small">
                  {p.items.length} {t('payments')} · {t('lastPaid')}: {prettyDate(p.items[0]?.date, lang)}
                </span>
                <div className="bar-track thin">
                  <motion.div className="bar-fill" style={{ background: FG[i % FG.length], opacity: 0.45 }}
                    initial={{ width: 0 }} animate={{ width: `${share}%` }} transition={{ duration: 0.9, delay: 0.15 }} />
                </div>
              </div>
              <div className="payee-amt">
                <strong>{rupee(p.total)}</strong>
                <motion.span animate={{ rotate: isOpen ? 180 : 0 }}><ChevronDown size={18} /></motion.span>
              </div>
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div className="payee-items" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28 }}>
                  {p.items.map((e) => (
                    <div className="payee-item" key={e.id}>
                      <div>
                        <span className="payee-item-name">{e.item}</span>
                        <span className="muted small">{prettyDate(e.date, lang)}</span>
                      </div>
                      <CategoryChip category={e.category} small />
                      <strong>{rupee(e.amount)}</strong>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
