import { motion } from 'framer-motion';
import { useCountUp } from '../lib/useCountUp';

/** Animated donut showing % of budget used. Color shifts mint → butter → coral. */
export default function BudgetRing({ pct, size = 132, label }) {
  const r = 52;
  const C = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, pct));
  const shown = useCountUp(Math.round(pct * 100));
  const color = pct >= 1 ? 'var(--coral)' : pct >= 0.7 ? 'var(--butter-strong)' : 'var(--mint-strong)';

  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" width={size} height={size}>
        <circle cx="60" cy="60" r={r} className="ring-track" />
        <motion.circle
          cx="60" cy="60" r={r}
          fill="none" stroke={color} strokeWidth="12" strokeLinecap="round"
          strokeDasharray={C}
          initial={{ strokeDashoffset: C }}
          animate={{ strokeDashoffset: C * (1 - clamped) }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          transform="rotate(-90 60 60)"
        />
      </svg>
      <div className="ring-center">
        <strong>{Math.round(shown)}%</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}
