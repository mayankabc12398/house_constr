import { useEffect, useState } from 'react';
import { Moon, Sun, ExternalLink, Link2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { BottomSheet } from './ui';
import { useApp } from '../store';
import { getScriptUrl, setScriptUrl, SHEET_URL } from '../lib/api';

export default function SettingsSheet({ open, onClose }) {
  const { t, lang, setLang, theme, setTheme, canEdit, scriptError, load } = useApp();
  const [url, setUrl] = useState('');

  useEffect(() => { if (open) setUrl(getScriptUrl()); }, [open]);

  const saveUrl = async () => {
    setScriptUrl(url);
    await load(true);
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={t('settings')}>
      <div className="form">
        <div className="field">
          <label>{t('language')}</label>
          <div className="seg">
            <button className={`seg-btn ${lang === 'en' ? 'active' : ''}`} onClick={() => setLang('en')}>English</button>
            <button className={`seg-btn ${lang === 'hi' ? 'active' : ''}`} onClick={() => setLang('hi')}>हिंदी</button>
          </div>
        </div>

        <div className="field">
          <label>{t('theme')}</label>
          <div className="seg">
            <button className={`seg-btn ${theme === 'light' ? 'active' : ''}`} onClick={() => setTheme('light')}>
              <Sun size={16} /> {t('light')}
            </button>
            <button className={`seg-btn ${theme === 'dark' ? 'active' : ''}`} onClick={() => setTheme('dark')}>
              <Moon size={16} /> {t('dark')}
            </button>
          </div>
        </div>

        <div className="field">
          <label htmlFor="s-url"><Link2 size={14} /> {t('scriptUrl')}</label>
          <input id="s-url" value={url} onChange={(e) => setUrl(e.target.value)}
            placeholder="https://script.google.com/macros/s/…/exec" autoComplete="off" spellCheck={false} />
          <p className="muted small">{t('scriptUrlHint')}</p>
          <button className="btn btn-primary" onClick={saveUrl} style={{ marginTop: 10 }}>{t('save')}</button>
          <div className={`status-pill ${canEdit ? 'ok' : 'warn'}`}>
            {canEdit ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
            {canEdit ? t('connected') : t('readOnly')}
          </div>
          {scriptError && <p className="form-err">{scriptError}</p>}
        </div>

        <a className="btn btn-ghost" href={SHEET_URL} target="_blank" rel="noreferrer">
          <ExternalLink size={16} /> {t('openSheet')}
        </a>
      </div>
    </BottomSheet>
  );
}
