import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { STRINGS } from './lib/i18n';
import * as api from './lib/api';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('lang') || 'en');
  const [theme, setTheme] = useState(
    () => localStorage.getItem('theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  );
  const [data, setData] = useState({ budget: 0, expenses: [] });
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState('');
  const [canEdit, setCanEdit] = useState(false);
  const [scriptError, setScriptError] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef();

  const t = useCallback((k) => STRINGS[lang][k] ?? STRINGS.en[k] ?? k, [lang]);

  useEffect(() => {
    localStorage.setItem('lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('theme', theme);
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'dark' ? '#171a2b' : '#fdf6f0');
  }, [theme]);

  const notify = useCallback((msg, kind = 'ok') => {
    clearTimeout(toastTimer.current);
    setToast({ msg, kind, id: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const load = useCallback(async (silent = false) => {
    if (!silent) setStatus((s) => (s === 'ready' ? 'ready' : 'loading'));
    try {
      const res = await api.fetchAll();
      setData({ budget: res.budget, expenses: res.expenses });
      setCanEdit(res.canEdit);
      setScriptError(res.scriptError || '');
      setStatus('ready');
      setError('');
    } catch (e) {
      setError(e.message);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    if (api.consumeConnectLink()) notify(STRINGS[lang].connected + ' ✓');
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  const mutate = useCallback(
    async (fn, okMsg) => {
      setBusy(true);
      try {
        const res = await fn();
        setData({ budget: res.budget, expenses: res.expenses });
        notify(okMsg);
        return true;
      } catch (e) {
        notify(e.message || 'Error', 'error');
        return false;
      } finally {
        setBusy(false);
      }
    },
    [notify]
  );

  const actions = useMemo(
    () => ({
      add: (d) => mutate(() => api.addExpense(d), STRINGS[lang].saved),
      update: (d) => mutate(() => api.updateExpense(d), STRINGS[lang].saved),
      remove: (d) => mutate(() => api.deleteExpense(d), STRINGS[lang].deleted),
      setBudget: (b) => mutate(() => api.saveBudget(b), STRINGS[lang].budgetSaved),
    }),
    [mutate, lang]
  );

  const totals = useMemo(() => {
    const spent = data.expenses.reduce((s, e) => s + e.amount, 0);
    return { budget: data.budget, spent, remaining: data.budget - spent, count: data.expenses.length };
  }, [data]);

  const value = {
    lang, setLang, theme, setTheme, t,
    data, totals, status, error, canEdit, scriptError, busy,
    load, actions, toast, notify,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
