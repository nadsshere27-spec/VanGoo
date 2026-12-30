// Student picks a time, then a van and driver with a free seat; the slot is then fixed
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle, Van } from '@phosphor-icons/react';
import { api } from '../../api.js';
import './schedule.css';

export default function MySchedule({ t, onExpired }) {
  const [items, setItems] = useState(null);
  const [time, setTime] = useState({}); // chosen time for each direction
  const [error, setError] = useState('');

  function fail(err) {
    if (err.status === 401) return onExpired();
    setError(err.status === 409 ? 'slotTaken' : 'fail');
  }
  const load = () => api('student/trips').then((d) => setItems(d.items)).catch(fail);
  useEffect(() => { load(); }, []);

  async function join(id) {
    if (!confirm(t.askJoin)) return;
    setError('');
    try { await api(`student/trips/${id}/join`, null, 'POST'); } catch (err) { fail(err); }
    load();
  }

  return (
    <section className="slots">
      <h2>{t.mySlots}</h2>
      {error && <p className="error" role="alert">{t[error]}</p>}
      {!items && !error && <p>{t.loading}</p>}
      {items && ['to_university', 'from_university'].map((direction) => {
        const trips = items.filter((i) => i.direction === direction);
        const mine = trips.find((i) => i.mine);
        const times = [...new Set(trips.map((i) => i.time))];
        return (
          <div key={direction}>
            <h3>{t[direction]}</h3>
            {mine ? (
              <motion.p className="fixed" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                <CheckCircle weight="fill" /> {t.yourSlot}: <bdi>{mine.time}</bdi> · {mine.driver} · <bdi>{mine.plate}</bdi>
              </motion.p>
            ) : (
              <>
                <p>{times.length ? t.pickTime : t.noSlots}</p>
                <div className="times">
                  {times.map((v) => (
                    <button key={v} aria-pressed={time[direction] === v} onClick={() => setTime({ ...time, [direction]: v })}><bdi>{v}</bdi></button>
                  ))}
                </div>
                {/* Vans slide in one after another when a time is chosen */}
                <AnimatePresence mode="wait">
                  <motion.ul key={time[direction]} className="vans" exit={{ opacity: 0 }}>
                    {trips.filter((i) => i.time === time[direction]).map((i, n) => (
                      <motion.li key={i.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: n * 0.08 }}>
                        <button onClick={() => join(i.id)}>
                          <Van weight="duotone" /> <b>{i.driver}</b> <bdi>{i.plate}</bdi> <span>{i.left} {t.seatsLeft}</span>
                        </button>
                      </motion.li>
                    ))}
                  </motion.ul>
                </AnimatePresence>
              </>
            )}
          </div>
        );
      })}
    </section>
  );
}
