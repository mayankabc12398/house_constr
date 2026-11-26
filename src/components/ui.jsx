import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X, Trash2, AlertCircle, CheckCircle2, Package, HardHat, Mountain, Columns3, BrickWall,
  Droplets, Zap, PaintRoller, DoorOpen, Grid3x3,
} from 'lucide-react';

const Icons = {
  X, Trash2, AlertCircle, CheckCircle2, Package, HardHat, Mountain, Columns3, BrickWall,
  Droplets, Zap, PaintRoller, DoorOpen, Grid3x3,
};
import { getCategory, getMode } from '../lib/categories';
import { useApp } from '../store';

export function useIsDesktop() {
  const q = '(min-width: 900px)';
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const fn = () => setM(mq.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, []);
  return m;
}

export const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } },
};
export const rise = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 260, damping: 24 } },
};

export function CategoryIcon({ category, size = 44 }) {
  const c = getCategory(category);
  const Icon = Icons[c.icon] || Icons.Package;
  return (
    <span className="cat-icon" style={{ width: size, height: size, background: c.bg, color: c.fg }}>
      <Icon size={size * 0.48} strokeWidth={2.2} />
    </span>
  );
}

export function CategoryChip({ category, small }) {
  const { lang } = useApp();
  const c = getCategory(category);
  return (
    <span className={`chip ${small ? 'chip-sm' : ''}`} style={{ background: c.bg, color: c.fg }}>
      {lang === 'hi' ? c.hi : c.key}
    </span>
  );
}

export function ModeChip({ mode }) {
  const { lang } = useApp();
  if (!mode) return null;
  const m = getMode(mode);
  return (
    <span className="chip chip-sm" style={{ background: m.bg, color: m.fg }}>
      {lang === 'hi' ? m.hi : m.key}
    </span>
  );
}

export function BottomSheet({ open, onClose, title, children, footer }) {
  const desktop = useIsDesktop();
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onClick={(e) => e.stopPropagation()}
            initial={desktop ? { opacity: 0, y: 30, scale: 0.97 } : { y: '100%' }}
            animate={desktop ? { opacity: 1, y: 0, scale: 1 } : { y: 0 }}
            exit={desktop ? { opacity: 0, y: 20, scale: 0.97 } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            drag={desktop ? false : 'y'}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 600) onClose();
            }}
          >
            {!desktop && <div className="sheet-handle" />}
            <div className="sheet-head">
              <h2>{title}</h2>
              <button className="icon-btn" onClick={onClose} aria-label="Close">
                <Icons.X size={20} />
              </button>
            </div>
            <div className="sheet-body" onPointerDownCapture={(e) => e.stopPropagation()}>
              {children}
            </div>
            {footer && <div className="sheet-foot">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({ open, title, hint, confirmText, cancelText, onConfirm, onCancel, busy }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="overlay center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onCancel}>
          <motion.div
            className="dialog"
            role="alertdialog"
            onClick={(e) => e.stopPropagation()}
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 26 }}
          >
            <div className="dialog-icon"><Icons.Trash2 size={26} /></div>
            <h3>{title}</h3>
            <p>{hint}</p>
            <div className="dialog-actions">
              <button className="btn btn-ghost" onClick={onCancel}>{cancelText}</button>
              <button className="btn btn-danger" onClick={onConfirm} disabled={busy}>
                {busy ? <span className="spinner" /> : confirmText}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Toast() {
  const { toast } = useApp();
  return (
    <div className="toast-wrap" aria-live="polite">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className={`toast ${toast.kind}`}
            initial={{ y: -30, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -20, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
          >
            {toast.kind === 'error' ? <Icons.AlertCircle size={18} /> : <Icons.CheckCircle2 size={18} />}
            <span>{toast.msg}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Skeleton({ h = 72, r = 20, style }) {
  return <div className="skeleton" style={{ height: h, borderRadius: r, ...style }} />;
}

export function EmptyState({ title, hint }) {
  return (
    <motion.div className="empty" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
      <div className="empty-art">🧱</div>
      <h3>{title}</h3>
      <p>{hint}</p>
    </motion.div>
  );
}

export function SectionTitle({ children, action }) {
  return (
    <div className="section-title">
      <h2>{children}</h2>
      {action}
    </div>
  );
}
