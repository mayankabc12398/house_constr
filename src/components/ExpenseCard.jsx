import { useRef, useState } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { Pencil, Trash2, User, StickyNote } from 'lucide-react';
import { CategoryIcon, CategoryChip, ModeChip, rise } from './ui';
import { prettyDate, rupee, rupeeExact } from '../lib/format';
import { getCategory } from '../lib/categories';
import { useApp } from '../store';

const OPEN_X = -136;

export default function ExpenseCard({ e, onEdit, onDelete, compact }) {
  const { lang, canEdit } = useApp();
  const controls = useAnimation();
  const [open, setOpen] = useState(false);
  const dragged = useRef(false);
  const c = getCategory(e.category);
  const qty = Number(e.quantity);
  const rate = qty > 0 && e.amount ? e.amount / qty : 0;

  const snap = (to) => {
    setOpen(to !== 0);
    controls.start({ x: to, transition: { type: 'spring', stiffness: 420, damping: 34 } });
  };

  return (
    <motion.div className="swipe-wrap" variants={rise} layout="position">
      {canEdit && (
        <div className="swipe-actions">
          <button className="swipe-btn edit" onClick={() => { snap(0); onEdit(e); }} aria-label="Edit">
            <Pencil size={18} />
          </button>
          <button className="swipe-btn del" onClick={() => { snap(0); onDelete(e); }} aria-label="Delete">
            <Trash2 size={18} />
          </button>
        </div>
      )}
      <motion.article
        className="exp-card"
        style={{ '--accent': c.dot }}
        drag={canEdit ? 'x' : false}
        dragDirectionLock
        dragConstraints={{ left: OPEN_X, right: 0 }}
        dragElastic={0.08}
        animate={controls}
        onDragStart={() => { dragged.current = true; }}
        onDragEnd={(_, info) => {
          snap(info.offset.x < -50 || (open && info.offset.x < 20) ? OPEN_X : 0);
          setTimeout(() => { dragged.current = false; }, 80); // swallow the click that follows a drag
        }}
        whileTap={{ scale: 0.985 }}
        onClick={() => {
          if (dragged.current) return;
          if (open) snap(0);
          else if (canEdit) onEdit(e);
        }}
      >
        <CategoryIcon category={e.category} size={compact ? 40 : 46} />
        <div className="exp-main">
          <div className="exp-row">
            <h4 className="exp-item">{e.item || '—'}</h4>
            <span className="exp-amt">{rupee(e.amount)}</span>
          </div>
          <div className="exp-row muted small">
            <span>{prettyDate(e.date, lang)}</span>
            {rate > 0 && (
              <span className="rate">
                {e.quantity} × {rupeeExact(rate)}
              </span>
            )}
          </div>
          {!compact && (
            <div className="exp-tags">
              <CategoryChip category={e.category} small />
              <ModeChip mode={e.mode} />
              {e.paidTo && (
                <span className="chip chip-sm chip-plain">
                  <User size={12} /> {e.paidTo}
                </span>
              )}
            </div>
          )}
          {!compact && e.notes && e.notes !== e.item && (
            <p className="exp-notes">
              <StickyNote size={12} /> {e.notes}
            </p>
          )}
        </div>
      </motion.article>
    </motion.div>
  );
}
