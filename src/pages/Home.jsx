import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Wallet, TrendingDown, PiggyBank, ListChecks, CalendarDays, Pencil, ChevronRight } from 'lucide-react';
import BudgetRing from '../components/BudgetRing';
import ExpenseCard from '../components/ExpenseCard';
import { CategoryIcon, EmptyState, SectionTitle, Skeleton, rise, stagger } from '../components/ui';
import { useApp } from '../store';
import { useCountUp } from '../lib/useCountUp';
import { monthKey, rupee, rupeeShort, todayISO } from '../lib/format';
import { categoryLabel, getCategory } from '../lib/categories';

function Money({ value, short }) {
  const v = useCountUp(value);
  return <>{short ? rupeeShort(v) : rupee(v)}</>;
}

function StatCard({ icon: Icon, label, value, tone, sub }) {
  return (
    <motion.div className={`stat-card tone-${tone}`} variants={rise} whileTap={{ scale: 0.97 }}>
      <span className="stat-icon"><Icon size={18} /></span>
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      {sub && <span className="stat-sub">{sub}</span>}
    </motion.div>
  );
}

export default function Home({ onEdit, onDelete, goTo, openBudget }) {
  const { t, lang, totals, data, status } = useApp();

  const byCat = useMemo(() => {
    const m = {};
    data.expenses.forEach((e) => { const k = e.category || 'Other'; m[k] = (m[k] || 0) + e.amount; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [data.expenses]);

  const thisMonth = useMemo(() => {
    const k = monthKey(todayISO());
    return data.expenses.filter((e) => monthKey(e.date) === k).reduce((s, e) => s + e.amount, 0);
  }, [data.expenses]);

  const recent = useMemo(
    () => [...data.expenses].sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.sno - a.sno).slice(0, 5),
    [data.expenses]
  );

  if (status === 'loading') {
    return (
      <div className="page">
        <Skeleton h={200} r={28} />
        <div className="stat-grid">{[0, 1, 2, 3].map((i) => <Skeleton key={i} h={112} />)}</div>
        <Skeleton h={220} />
      </div>
    );
  }

  const hasBudget = totals.budget > 0;
  const pct = hasBudget ? totals.spent / totals.budget : 0;
  const over = hasBudget && totals.remaining < 0;
  const max = byCat[0]?.[1] || 1;

  return (
    <motion.div className="page" variants={stagger} initial="hidden" animate="show">
      <motion.section className="hero" variants={rise}>
        <div className="hero-blob b1" />
        <div className="hero-blob b2" />
        <div className="hero-text">
          <span className="hero-label">{t('spent')}</span>
          <h1 className="hero-amount"><Money value={totals.spent} /></h1>
          {hasBudget ? (
            <button className="hero-budget" onClick={openBudget}>
              {t('budget')}: <b>{rupee(totals.budget)}</b> <Pencil size={13} />
            </button>
          ) : (
            <button className="hero-budget cta" onClick={openBudget}>
              <Wallet size={14} /> {t('budgetNotSet')}
            </button>
          )}
          {over && <span className="badge-over">⚠ {t('overBudget')}</span>}
        </div>
        {hasBudget && <BudgetRing pct={pct} label={t('used')} size={106} />}
      </motion.section>

      <div className="stat-grid">
        <StatCard icon={Wallet} tone="lilac" label={t('totalBudget')} value={hasBudget ? <Money value={totals.budget} short /> : '—'} />
        <StatCard icon={TrendingDown} tone="peach" label={t('spent')} value={<Money value={totals.spent} short />} />
        <StatCard icon={PiggyBank} tone={over ? 'rose' : 'mint'} label={t('remaining')}
          value={hasBudget ? <Money value={totals.remaining} short /> : '—'} />
        <StatCard icon={ListChecks} tone="sky" label={t('entries')} value={totals.count}
          sub={<><CalendarDays size={12} /> {t('thisMonth')}: {rupeeShort(thisMonth)}</>} />
      </div>

      {data.expenses.length === 0 ? (
        <motion.div variants={rise}><EmptyState title={t('startTitle')} hint={t('startHint')} /></motion.div>
      ) : (<>
      <motion.section className="card" variants={rise}>
        <SectionTitle>{t('byCategory')}</SectionTitle>
        <div className="cat-bars">
          {byCat.map(([k, v], i) => {
            const c = getCategory(k);
            return (
              <div className="cat-bar" key={k}>
                <CategoryIcon category={k} size={36} />
                <div className="cat-bar-main">
                  <div className="exp-row">
                    <span className="cat-bar-name">{categoryLabel(k, lang)}</span>
                    <span className="cat-bar-amt">{rupee(v)}</span>
                  </div>
                  <div className="bar-track">
                    <motion.div className="bar-fill" style={{ background: c.dot }}
                      initial={{ width: 0 }} animate={{ width: `${(v / max) * 100}%` }}
                      transition={{ delay: 0.2 + i * 0.07, duration: 0.8, ease: [0.22, 1, 0.36, 1] }} />
                  </div>
                  <span className="muted small">{((v / (totals.spent || 1)) * 100).toFixed(1)}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </motion.section>

      <motion.section variants={rise}>
        <SectionTitle action={<button className="link-btn" onClick={() => goTo('expenses')}>{t('seeAll')} <ChevronRight size={16} /></button>}>
          {t('recent')}
        </SectionTitle>
        <motion.div className="list" variants={stagger} initial="hidden" animate="show">
          {recent.map((e) => <ExpenseCard key={e.id} e={e} onEdit={onEdit} onDelete={onDelete} />)}
        </motion.div>
      </motion.section>
      </>)}
    </motion.div>
  );
}
