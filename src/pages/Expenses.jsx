import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, X, ArrowDownUp, Hand } from 'lucide-react';
import ExpenseCard from '../components/ExpenseCard';
import { EmptyState, Skeleton, stagger } from '../components/ui';
import { useApp } from '../store';
import { getCategory, categoryLabel, getMode, MODES, normalizeMode } from '../lib/categories';
import { monthKey, monthLabel, rupee } from '../lib/format';

export default function Expenses({ onEdit, onDelete }) {
  const { t, lang, data, status, canEdit } = useApp();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [mode, setMode] = useState('');
  const [sort, setSort] = useState('new');

  const cats = useMemo(() => [...new Set(data.expenses.map((e) => e.category || 'Other'))], [data.expenses]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    let list = data.expenses.filter((e) => {
      if (cat && (e.category || 'Other') !== cat) return false;
      if (mode && normalizeMode(e.mode) !== mode) return false;
      if (!s) return true;
      return [e.item, e.paidTo, e.notes, e.category, categoryLabel(e.category, 'hi')]
        .some((x) => String(x || '').toLowerCase().includes(s));
    });
    const cmp = {
      new: (a, b) => (b.date || '').localeCompare(a.date || '') || b.sno - a.sno,
      old: (a, b) => (a.date || '').localeCompare(b.date || '') || a.sno - b.sno,
      high: (a, b) => b.amount - a.amount,
      low: (a, b) => a.amount - b.amount,
    }[sort];
    return [...list].sort(cmp);
  }, [data.expenses, q, cat, mode, sort]);

  const groups = useMemo(() => {
    if (sort === 'high' || sort === 'low') return [{ key: 'all', items: filtered }];
    const out = [];
    filtered.forEach((e) => {
      const k = monthKey(e.date) || '—';
      let g = out[out.length - 1];
      if (!g || g.key !== k) out.push((g = { key: k, items: [] }));
      g.items.push(e);
    });
    return out;
  }, [filtered, sort]);

  const total = filtered.reduce((s, e) => s + e.amount, 0);
  const sorts = ['new', 'old', 'high', 'low'];
  const sortLabel = { new: t('sortNew'), old: t('sortOld'), high: t('sortHigh'), low: t('sortLow') };

  return (
    <div className="page">
      <div className="sticky-tools">
        <div className="search">
          <Search size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} />
          {q && <button className="icon-btn sm" onClick={() => setQ('')} aria-label="Clear"><X size={16} /></button>}
        </div>
        <div className="chip-scroll">
          <button className={`chip chip-btn ${!cat ? 'active' : ''}`} onClick={() => setCat('')}>{t('all')}</button>
          {cats.map((k) => {
            const c = getCategory(k);
            return (
              <button key={k} className={`chip chip-btn ${cat === k ? 'active' : ''}`}
                style={{ '--cbg': c.bg, '--cfg': c.fg }} onClick={() => setCat(cat === k ? '' : k)}>
                {categoryLabel(k, lang)}
              </button>
            );
          })}
        </div>
        <div className="tool-row">
          <div className="mini-seg">
            <button className={!mode ? 'active' : ''} onClick={() => setMode('')}>{t('all')}</button>
            {MODES.filter((m) => data.expenses.some((e) => normalizeMode(e.mode) === m.key)).map((m) => (
              <button key={m.key} className={mode === m.key ? 'active' : ''} onClick={() => setMode(mode === m.key ? '' : m.key)}>
                {lang === 'hi' ? getMode(m.key).hi : m.key}
              </button>
            ))}
          </div>
          <button className="sort-btn" onClick={() => setSort(sorts[(sorts.indexOf(sort) + 1) % sorts.length])}>
            <ArrowDownUp size={15} /> {sortLabel[sort]}
          </button>
        </div>
      </div>

      {status === 'loading' ? (
        <div className="list">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} h={96} />)}</div>
      ) : filtered.length === 0 ? (
        <EmptyState title={t('noResults')} hint={t('noResultsHint')} />
      ) : (
        <>
          <motion.div className="summary-strip" key={`${cat}${mode}${q}`} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
            <span>{filtered.length} {t('entries')}</span>
            <strong>{t('total')}: {rupee(total)}</strong>
          </motion.div>
          {canEdit && <p className="swipe-hint"><Hand size={14} /> {t('swipeHint')}</p>}
          {groups.map((g) => (
              <section key={g.key} className="month-group">
                {g.key !== 'all' && (
                  <div className="month-head">
                    <span>{monthLabel(g.key, lang)}</span>
                    <span>{rupee(g.items.reduce((s, e) => s + e.amount, 0))}</span>
                  </div>
                )}
                <motion.div className="list grid-cards" variants={stagger} initial="hidden" animate="show">
                  {g.items.map((e) => <ExpenseCard key={e.id} e={e} onEdit={onEdit} onDelete={onDelete} />)}
                </motion.div>
              </section>
            ))}
        </>
      )}
    </div>
  );
}
