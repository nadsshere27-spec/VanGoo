// Admin home: live totals, fee status and overdue students
import { useEffect, useState } from 'react';
import { animate, motion, useReducedMotion } from 'motion/react';
import { api } from '../../api.js';

// Counts up to the total; shows it at once for reduced motion
function Count({ to }) {
  const still = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (still) return setN(to);
    const run = animate(0, to, { duration: 0.9, onUpdate: (v) => setN(Math.round(v)) });
    return () => run.stop();
  }, [to]);
  return <b>{n}</b>;
}

export default function Overview({ t, user, onExpired }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    Promise.all(['students', 'drivers', 'vehicles', 'fees'].map((p) => api(`admin/${p}`)))
      .then(([s, d, v, f]) => setData({ students: s.items, drivers: d.items, vehicles: v.items, fees: f.items }))
      .catch((err) => (err.status === 401 ? onExpired() : setFailed(true)));
  }, []);

  if (failed) return <p className="error" role="alert">{t.fail}</p>;
  if (!data) return <div className="skeleton" role="status" aria-label={t.loading}><i /><i /><i /></div>;

  const active = (list) => list.filter((x) => x.userId?.status === 'active');
  const vans = data.vehicles.filter((v) => v.isActive);
  const totals = [
    ['students', active(data.students).length, '#E94A82', 'students'],
    ['drivers', active(data.drivers).length, '#FFC2D4', 'drivers'],
    ['vehicles', vans.length, '#87D9B5', 'vehicles'],
    ['seats', vans.reduce((sum, v) => sum + v.seats, 0), '#F4B72B', 'vehicles'],
  ];
  // Only the newest month is summarised; older unpaid fees are listed below
  const month = data.fees.map((f) => f.period).sort().at(-1);
  const parts = ['paid', 'pending', 'overdue']
    .map((s) => [s, data.fees.filter((f) => f.period === month && f.status === s).length]);
  const late = data.fees.filter((f) => f.status === 'overdue');
  const nameOf = (id) => data.students.find((s) => s.userId?._id === id)?.userId.name;

  return (
    <>
      <h1>{t.welcome}, {user.name}</h1>
      <div className="totals">
        {totals.map(([label, value, color, page], i) => (
          <motion.a key={label} href={`#${page}`} style={{ background: color }} initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} whileHover={{ y: -4 }}>
            <Count to={value} />
            <span>{t[label]}</span>
          </motion.a>
        ))}
      </div>

      <h2>{t.fees} <bdi>{month}</bdi></h2>
      <div className="bar">
        {parts.map(([s, n]) => n > 0 && (
          <motion.i key={s} className={s} style={{ flexGrow: n }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
            transition={{ duration: 0.7 }} />
        ))}
      </div>
      <p className="legend">{parts.map(([s, n]) => <span key={s} className={s}>{t[s]}: {n}</span>)}</p>

      <h2>{t.attention}</h2>
      {late.length === 0 && <p>{t.allClear}</p>}
      <ul className="timeline">
        {late.map((f, i) => (
          <motion.li key={f._id} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}>
            <a href="#fees">{nameOf(f.studentId)}</a>
            <span><bdi>PKR {f.amount}</bdi> · {t.dueDate}: <bdi>{f.dueDate}</bdi></span>
          </motion.li>
        ))}
      </ul>
    </>
  );
}
