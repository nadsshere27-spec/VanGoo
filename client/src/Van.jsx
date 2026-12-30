// The van menu: its three windows are the login choices
import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { GraduationCap, SteeringWheel, ShieldCheck } from '@phosphor-icons/react';

const roles = [['student', GraduationCap], ['driver', SteeringWheel], ['admin', ShieldCheck]];
const ink = '#0F2A31', pink = '#E94A82', mint = '#87D9B5', yellow = '#F4B72B', cream = '#FFF6E4';

export default function Van({ t, rtl, muted, onPick }) {
  const [picked, setPicked] = useState(null);
  const still = useReducedMotion();

  function choose(role) {
    if (picked) return; // ignore double taps
    if (!muted) new Audio('/horn.wav').play().catch(() => {});
    if (still) return onPick(role);
    setPicked(role);
  }

  return (
    <div className="road">
      <motion.div
        className="van"
        animate={{ x: picked ? (rtl ? '-110vw' : '110vw') : 0 }}
        transition={{ duration: 0.8, ease: 'easeIn' }}
        onAnimationComplete={() => picked && onPick(picked)}
      >
        <svg viewBox="180 150 450 215" aria-hidden="true">
          <g stroke={ink} strokeWidth="4" strokeLinejoin="round">
            <rect x="218" y="156" width="285" height="20" fill="#FFC2D4" />
            <path d="M200 170H540Q556 171 566 184L616 256Q626 270 626 285V322Q626 336 610 336H198Q182 336 182 320V188Q182 170 200 170Z" fill={yellow} />
            <path d="M555 194L601 262H555Z" fill={mint} />
            <path d="M182 284H626V310H182Z" fill={pink} />
            <path d="M182 310H626V323H182Z" fill={mint} />
            {Array.from({ length: 15 }, (_, i) => (
              <path key={i} d={`M${198 + i * 24} 172a12 11 0 0 0 24 0Z`} strokeWidth="2" fill={[pink, mint, cream][i % 3]} />
            ))}
            {Array.from({ length: 16 }, (_, i) => (
              <path key={i} d={`M${202 + i * 27} 287l10 10-10 10-10-10Z`} strokeWidth="2" fill={i % 2 ? mint : yellow} />
            ))}
            {[200, 596].map((x) => (
              <g key={x} strokeWidth="2">
                {[0, 60, 120].map((a) => <ellipse key={a} cx={x} cy="272" rx="11" ry="4" fill={cream} transform={`rotate(${a} ${x} 272)`} />)}
                <circle cx={x} cy="272" r="5" fill={pink} />
              </g>
            ))}
          </g>
          {[273, 531].map((x) => (
            <g key={x}><circle cx={x} cy="337" r="27" fill={ink} stroke={cream} strokeWidth="3" /><circle cx={x} cy="337" r="10" fill={cream} /></g>
          ))}
          {/* Shown only in dark mode; being inside the SVG, it moves and mirrors with the van */}
          <g className="night">
            <defs>
              <linearGradient id="beam">
                <stop offset="0" stopColor="#FFE08A" stopOpacity=".7" />
                <stop offset="1" stopColor="#FFE08A" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d="M624 292L770 262V352L624 312Z" fill="url(#beam)" />
            <ellipse cx="621" cy="302" rx="5" ry="11" fill="#FFF0BF" />
            <rect x="181" y="236" width="8" height="16" rx="3" fill="#FF4D6D" />
          </g>
        </svg>
        {roles.map(([role, Icon], i) => (
          <button key={role} className={`window ${picked === role ? 'on' : ''}`}
            style={{ insetInlineStart: `${((42 + i * 111) / 450) * 100}%` }} onClick={() => choose(role)}>
            <Icon aria-hidden="true" />
            <span>{t[role]}</span>
          </button>
        ))}
      </motion.div>
    </div>
  );
}
