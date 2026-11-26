import { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Home as HomeIcon, ReceiptText, Users, PieChart, Plus, Settings, RefreshCw, Languages, Moon, Sun, Info, WifiOff } from 'lucide-react';
import { useApp } from './store';
import Home from './pages/Home';
import Expenses from './pages/Expenses';
import Payees from './pages/Payees';
import Reports from './pages/Reports';
import ExpenseForm from './components/ExpenseForm';
import SettingsSheet from './components/SettingsSheet';
import BudgetSheet from './components/BudgetSheet';
import { ConfirmDialog, Toast } from './components/ui';

const TABS = [
  { key: 'home', icon: HomeIcon },
  { key: 'expenses', icon: ReceiptText },
  { key: 'payees', icon: Users },
  { key: 'reports', icon: PieChart },
];

export default function App() {
  const { t, lang, setLang, theme, setTheme, canEdit, status, error, load, actions, busy, notify } = useApp();
  const [tab, setTab] = useState('home');
  const [form, setForm] = useState({ open: false, editing: null });
  const [confirm, setConfirm] = useState(null);
  const [settings, setSettings] = useState(false);
  const [budget, setBudget] = useState(false);
  const [spinning, setSpinning] = useState(false);

  const goTo = (k) => { setTab(k); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const onEdit = useCallback((e) => setForm({ open: true, editing: e }), []);
  const onDelete = useCallback((e) => setConfirm(e), []);
  const openAdd = () => (canEdit ? setForm({ open: true, editing: null }) : (notify(t('readOnlyHint'), 'error'), setSettings(true)));
  const openBudget = () => (canEdit ? setBudget(true) : (notify(t('readOnlyHint'), 'error'), setSettings(true)));

  const refresh = async () => {
    setSpinning(true);
    await load(true);
    setTimeout(() => setSpinning(false), 500);
  };

  const pageProps = { onEdit, onDelete, goTo, openBudget };
  const Page = { home: Home, expenses: Expenses, payees: Payees, reports: Reports }[tab];

  return (
    <div className="app">
      {/* Desktop sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-logo">🏠</span>
          <div>
            <strong>{t('appTitle')}</strong>
            <span>{t('appSubtitle')}</span>
          </div>
        </div>
        <nav>
          {TABS.map(({ key, icon: Icon }) => (
            <button key={key} className={`side-link ${tab === key ? 'active' : ''}`} onClick={() => goTo(key)}>
              {tab === key && <motion.span layoutId="side-pill" className="side-pill" />}
              <Icon size={20} /> <span>{t(key)}</span>
            </button>
          ))}
        </nav>
        <button className="btn btn-primary side-add" onClick={openAdd}><Plus size={18} /> {t('addExpense')}</button>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="brand mobile-only">
            <span className="brand-logo">🏠</span>
            <div>
              <strong>{t('appTitle')}</strong>
              <span>{t('appSubtitle')}</span>
            </div>
          </div>
          <h1 className="page-title desktop-only">{t(tab)}</h1>
          <div className="top-actions">
            <button className="icon-btn lang-btn" onClick={() => setLang(lang === 'en' ? 'hi' : 'en')} aria-label={t('language')}>
              <Languages size={18} /> <span>{lang === 'en' ? 'हि' : 'EN'}</span>
            </button>
            <button className="icon-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={t('theme')}>
              <motion.span key={theme} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} style={{ display: 'flex' }}>
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              </motion.span>
            </button>
            <button className="icon-btn" onClick={refresh} aria-label={t('refresh')}>
              <RefreshCw size={18} className={spinning ? 'spin' : ''} />
            </button>
            <button className="icon-btn" onClick={() => setSettings(true)} aria-label={t('settings')}>
              <Settings size={18} />
            </button>
          </div>
        </header>

        {status === 'ready' && !canEdit && (
          <motion.button className="banner" onClick={() => setSettings(true)} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
            <Info size={16} /> <span><b>{t('readOnly')}</b> — {t('readOnlyHint')}</span>
          </motion.button>
        )}

        {status === 'error' ? (
          <div className="page">
            <div className="card error-card">
              <WifiOff size={36} />
              <h3>{t('loadError')}</h3>
              <p className="muted small">{error}</p>
              <button className="btn btn-primary" onClick={() => load()}>{t('retry')}</button>
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.main key={tab} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.22 }}>
              <Page {...pageProps} />
            </motion.main>
          </AnimatePresence>
        )}
      </div>

      {/* Mobile FAB + bottom nav */}
      <motion.button className="fab" onClick={openAdd} whileTap={{ scale: 0.88 }} whileHover={{ scale: 1.05 }}
        initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.3 }}
        aria-label={t('addExpense')}>
        <Plus size={26} strokeWidth={2.6} />
      </motion.button>

      <nav className="bottom-nav">
        {TABS.map(({ key, icon: Icon }) => (
          <button key={key} className={`nav-btn ${tab === key ? 'active' : ''}`} onClick={() => goTo(key)}>
            {tab === key && <motion.span layoutId="nav-pill" className="nav-pill" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
            <Icon size={21} />
            <span>{t(key)}</span>
          </button>
        ))}
      </nav>

      <ExpenseForm open={form.open} editing={form.editing} onClose={() => setForm({ open: false, editing: null })} />
      <SettingsSheet open={settings} onClose={() => setSettings(false)} />
      <BudgetSheet open={budget} onClose={() => setBudget(false)} />
      <ConfirmDialog
        open={!!confirm}
        title={t('deleteConfirm')}
        hint={confirm ? `${confirm.item} · ₹${confirm.amount.toLocaleString('en-IN')} — ${t('deleteHint')}` : ''}
        confirmText={t('delete')}
        cancelText={t('cancel')}
        busy={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={async () => { if (await actions.remove(confirm)) setConfirm(null); }}
      />
      <Toast />
    </div>
  );
}
