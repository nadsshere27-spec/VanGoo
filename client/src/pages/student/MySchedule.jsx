// The student's week: one-day changes before the cutoff, and the fixed weekly van
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LockSimple, Van } from '@phosphor-icons/react';
import { api } from '../../api.js';

export default function MySchedule({ t, onExpired }) {
  const [data, setData] = useState(null);
  const [date, setDate] = useState('');
  const [error, setError] = useState('');
  const [changing, setChanging] = useState(''); // direction whose weekly van is being changed

  function fail(err) {
    if (err.status === 401) return onExpired();
    setError(err.status === 409 ? 'slotTaken' : err.status === 403 ? 'locked' : 'fail');
  }
  const load = () => api('student/trips').then(setData).catch(fail);
  useEffect(() => { load(); }, []);

  async function send(path, body) {
    setError('');
    try { await api(path, body, 'POST'); setChanging(''); } catch (err) { fail(err); }
    load();
  }

  if (!data) return <p>{error ? t[error] : t.loading}</p>;
  const { items, days } = data;
  const chosen = days.find((d) => d.date === date) ?? days[0];
  const find = (id) => items.find((i) => i.id === id);

  return (
    <>
      {error && <p className="error" role="alert">{t[error]}</p>}
      <section className="card">
        <h2>{t.myWeek}</h2>
        <div className="week">
          {days.map((d) => (
            <button key={d.date} aria-pressed={d.date === chosen.date} onClick={() => setDate(d.date)}>
              {d.date === chosen.date && <motion.i layoutId="day" />}
              <span>{t.weekdays[d.day]}</span><b>{d.date.slice(8)}</b>
              {d.rides.map((r) => <small key={r.direction} dir="ltr">{find(r.tripId)?.time ?? '--'}</small>)}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={chosen.date} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.18 }}>
            {!chosen.open && <p><LockSimple weight="fill" /> {t.locked} <bdi>{data.cutoff}</bdi></p>}
            {chosen.rides.map((r) => {
              const trip = find(r.tripId);
              const options = items.filter((i) => i.direction === r.direction && i.days.includes(chosen.day) && i.id !== r.tripId);
              return (
                <div className="ride" key={r.direction}>
                  <Van weight="duotone" />
                  <div>
                    <b>{t[r.direction]}: {trip ? <bdi>{trip.time}</bdi> : t.noRide}</b>
                    <small>{trip && <>{trip.driver} · <bdi>{trip.plate}</bdi></>} {r.changed && <em>{t.changed}</em>}</small>
                  </div>
                  {chosen.open && (
                    <select value="" aria-label={t.change} onChange={(e) => send('student/days', { date: chosen.date, direction: r.direction, choice: e.target.value })}>
                      <option value="" disabled>{t.change}</option>
                      {trip && <option value="none">{t.noRide}</option>}
                      {r.changed && <option value="usual">{t.usual}</option>}
                      {options.map((i) => <option key={i.id} value={i.id}>{i.time} · {i.driver} · {i.plate}</option>)}
                    </select>
                  )}
                </div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </section>

      <section className="card">
        <h2>{t.mySlots}</h2>
        {['to_university', 'from_university'].map((direction) => {
          const mine = items.find((i) => i.direction === direction && i.mine);
          const free = items.filter((i) => i.direction === direction && !i.mine && i.left > 0);
          const open = !mine || changing === direction;
          return (
            <div key={direction}>
              <div className="ride">
                <Van weight="duotone" />
                <div><b>{t[direction]}: {mine ? <bdi>{mine.time}</bdi> : t.noRide}</b><small>{mine && <>{mine.driver} · <bdi>{mine.plate}</bdi></>}</small></div>
                {mine && <button className="link" onClick={() => setChanging(open ? '' : direction)}>{open ? t.close : t.change}</button>}
              </div>
              {open && free.map((i, n) => (
                <motion.button key={i.id} className="option" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: n * 0.06 }}
                  onClick={() => confirm(t.askWeekly) && send(`student/trips/${i.id}/join`, {})}>
                  <bdi>{i.time}</bdi> <b>{i.driver}</b> <bdi>{i.plate}</bdi> <span>{i.left} {t.seatsLeft}</span>
                </motion.button>
              ))}
            </div>
          );
        })}
      </section>
    </>
  );
}
