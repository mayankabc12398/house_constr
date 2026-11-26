import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { CategoryIcon, EmptyState, SectionTitle, Skeleton, rise, stagger } from '../components/ui';
import { useApp } from '../store';
import { getCategory, categoryLabel, getMode, normalizeMode } from '../lib/categories';
import { monthKey, monthLabel, prettyDate, rupee, rupeeShort } from '../lib/format';

function Tip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tip">
      {label && <span>{label}</span>}
      <strong>{rupee(payload[0].value)}</strong>
    </div>
  );
}

export default function Reports() {
  const { t, lang, data, status, totals } = useApp();

  const cat = useMemo(() => {
    const m = {};
    data.expenses.forEach((e) => { const k = e.category || 'Other'; m[k] = (m[k] || 0) + e.amount; });
    return Object.entries(m).map(([k, v]) => ({ key: k, name: categoryLabel(k, lang), value: v, color: getCategory(k).dot }))
      .sort((a, b) => b.value - a.value);
  }, [data.expenses, lang]);

  const monthly = useMemo(() => {
    const m = {};
    data.expenses.forEach((e) => { const k = monthKey(e.date); if (k) m[k] = (m[k] || 0) + e.amount; });
    return Object.keys(m).sort().map((k) => ({ key: k, name: monthLabel(k, lang, false), full: monthLabel(k, lang), value: m[k] }));
  }, [data.expenses, lang]);

  const modes = useMemo(() => {
    const m = {};
    data.expenses.forEach((e) => { const k = normalizeMode(e.mode) || '—'; m[k] = (m[k] || 0) + e.amount; });
    return Object.entries(m).map(([k, v]) => ({ key: k, mode: getMode(k), value: v })).sort((a, b) => b.value - a.value);
  }, [data.expenses]);

  const top = useMemo(() => [...data.expenses].sort((a, b) => b.amount - a.amount).slice(0, 5), [data.expenses]);

  if (status === 'loading') return <div className="page">{[0, 1, 2].map((i) => <Skeleton key={i} h={240} />)}</div>;

  if (!data.expenses.length) return <div className="page"><EmptyState title={t('startTitle')} hint={t('startHint')} /></div>;

  const avg = totals.count ? totals.spent / totals.count : 0;

  return (
    <motion.div className="page reports" variants={stagger} initial="hidden" animate="show">
      <motion.section className="card" variants={rise}>
        <SectionTitle>{t('byCategory')}</SectionTitle>
        <div className="donut-wrap">
          <div className="donut">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={cat} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="92%" paddingAngle={3}
                  cornerRadius={8} stroke="none" animationDuration={900}>
                  {cat.map((c) => <Cell key={c.key} fill={c.color} />)}
                </Pie>
                <Tooltip content={<Tip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-center">
              <span>{t('total')}</span>
              <strong>{rupeeShort(totals.spent)}</strong>
            </div>
          </div>
          <ul className="legend">
            {cat.map((c) => (
              <li key={c.key}>
                <i style={{ background: c.color }} />
                <span>{c.name}</span>
                <b>{((c.value / (totals.spent || 1)) * 100).toFixed(c.value / (totals.spent || 1) < 0.1 ? 1 : 0)}%</b>
              </li>
            ))}
          </ul>
        </div>
      </motion.section>

      <motion.section className="card" variants={rise}>
        <SectionTitle>{t('monthly')}</SectionTitle>
        <div className="bar-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
              <defs>
                <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#b9a5f3" />
                  <stop offset="100%" stopColor="#f6a5bd" />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} />
              <YAxis tickFormatter={(v) => rupeeShort(v).replace('₹', '')} tickLine={false} axisLine={false} width={44}
                tick={{ fill: 'var(--muted)', fontSize: 11 }} />
              <Tooltip content={({ active, payload }) => <Tip active={active} payload={payload} label={payload?.[0]?.payload.full} />}
                cursor={{ fill: 'var(--hover)', radius: 10 }} />
              <Bar dataKey="value" fill="url(#barGrad)" radius={[10, 10, 4, 4]} maxBarSize={38} animationDuration={900} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.section>

      <motion.section className="card" variants={rise}>
        <SectionTitle>{t('paymentSplit')}</SectionTitle>
        <div className="mode-split">
          <div className="split-bar">
            {modes.map((m, i) => (
              <motion.span key={m.key} style={{ background: m.mode.fg, opacity: 0.55 }}
                initial={{ width: 0 }} animate={{ width: `${(m.value / (totals.spent || 1)) * 100}%` }}
                transition={{ duration: 0.9, delay: 0.1 * i }} />
            ))}
          </div>
          {modes.map((m) => (
            <div className="mode-row" key={m.key}>
              <span className="chip chip-sm" style={{ background: m.mode.bg, color: m.mode.fg }}>{lang === 'hi' ? m.mode.hi : m.mode.key}</span>
              <span className="muted small">{((m.value / (totals.spent || 1)) * 100).toFixed(1)}%</span>
              <strong>{rupee(m.value)}</strong>
            </div>
          ))}
          <div className="mode-row avg">
            <span>{t('avgPerEntry')}</span>
            <strong>{rupee(avg)}</strong>
          </div>
        </div>
      </motion.section>

      <motion.section className="card" variants={rise}>
        <SectionTitle>{t('topItems')}</SectionTitle>
        <ol className="top-list">
          {top.map((e, i) => (
            <li key={e.id}>
              <span className="rank">{i + 1}</span>
              <CategoryIcon category={e.category} size={36} />
              <div>
                <span className="payee-item-name">{e.item}</span>
                <span className="muted small">{prettyDate(e.date, lang)}{e.paidTo ? ` · ${e.paidTo}` : ''}</span>
              </div>
              <strong>{rupee(e.amount)}</strong>
            </li>
          ))}
        </ol>
      </motion.section>
    </motion.div>
  );
}
