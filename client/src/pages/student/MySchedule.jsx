// The student's rides: next ride, the 7 days with one-day changes, and the weekly van
import { ask } from '../../ui/ask.jsx';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, LockSimple, Van } from '@phosphor-icons/react';
import { api } from '../../api.js';

const DIRECTIONS = ['to_university', 'from_university'];

// Loaded once and shared by every part of the student app
export function useSchedule(onExpired) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  function fail(err) {
    if (err.status === 401) return onExpired();
    setError(err.status === 409 ? 'slotTaken' : err.status === 403 ? 'locked' : err.status === 429 ? 'waitReply' : err.status === 422 ? 'tooLate' : 'fail');
  }
  const load = () => api('student/trips').then(setData).catch(fail);
  useEffect(() => { load(); }, []);

  // Returns true when saved, and reloads either way so seat counts stay true
  async function send(path, body) {
    setError('');
    let saved = false;
    try { await api(path, body, 'POST'); saved = true; } catch (err) { fail(err); }
    await load();
    return saved;
  }
  return { data, error, send, find: (id) => data.items.find((i) => i.id === id) };
}

const Waiting = ({ t, error }) => (error ? <p className="error" role="alert">{t[error]}</p> : <div className="skeleton" aria-label={t.loading} />);

export function NextRide({ t, schedule: { data, error, find } }) {
  if (!data) return <Waiting t={t} error={error} />;
  // First ride that has not left yet, in Pakistan time
  const now = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Karachi' }).slice(0, 16);
  const next = data.days
    .flatMap((d, index) => d.rides.map((r) => ({ ...r, date: d.date, day: d.day, index, trip: find(r.tripId) })))
    .filter((r) => r.trip && `${r.date} ${r.trip.time}` > now)
    .sort((a, b) => `${a.date} ${a.trip.time}`.localeCompare(`${b.date} ${b.trip.time}`))[0];

  if (!next) return <div className="next"><p>{t.noNext}</p><a href="#van">{t.mySlots}</a></div>;
  const places = next.direction === 'to_university' ? [t.homeShort, t.university] : [t.university, t.homeShort];
  return (
    <motion.div className="next" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
      <p>{t.nextRide} · {next.index === 0 ? t.today : next.index === 1 ? t.tomorrow : t.weekdays[next.day]}</p>
      <strong dir="ltr">{next.trip.time}</strong>
      <div className="route"><i /></div>
      <div className="ends"><span>{places[0]}</span><span>{places[1]} <bdi>{next.trip.ends}</bdi></span></div>
      <p><Van weight="duotone" /> {next.trip.driver} · <bdi>{next.trip.plate}</bdi></p>
    </motion.div>
  );
}

export function Week({ t, schedule: { data, error, send, find } }) {
  const [date, setDate] = useState('');
  if (!data) return <div />;
  const { items, days } = data;
  const chosen = days.find((d) => d.date === date) ?? days[0];

  return (
    <section>
      <h2>{t.myWeek}</h2>
      {error && <p className="error" role="alert">{t[error]}</p>}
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
          {chosen.rides.some((r) => !r.open) && <p className="lock"><LockSimple weight="fill" /> {t.locked}</p>}
          {chosen.rides.map((r) => {
            const trip = find(r.tripId);
            const options = items.filter((i) => i.direction === r.direction && i.days.includes(chosen.day) && i.id !== r.tripId);
            const Arrow = r.direction === 'to_university' ? ArrowRight : ArrowLeft;
            return (
              <div className="ride" key={r.direction}>
                <Arrow weight="bold" />
                <div>
                  <b>{t[r.direction]}: {trip ? <bdi>{trip.time}</bdi> : t.noRide}</b>
                  <small>{trip && <>{trip.driver} · <bdi>{trip.plate}</bdi></>} {r.changed && <em>{t.changed}</em>}</small>
                </div>
                {r.open && (
                  <select value="" aria-label={t.change} onChange={(e) => send('student/days', { date: chosen.date, direction: r.direction, choice: e.target.value })}>
                    <option value="" disabled>{t.change}</option>
                    {trip && <option value="none">{t.noRide}</option>}
                    {r.changed && <option value="usual">{t.usual}</option>}
                    {options.map((i) => <option key={i.id} value={i.id}>{i.time} · {i.driver} · {i.plate}</option>)}
                  </select>
                )}
                {r.request && <em className="asked">{t[`req_${r.request.status}`]}{r.request.reason && `: ${r.request.reason}`}</em>}
                {!r.open && r.request?.status !== 'pending' && (
                  <select value="" aria-label={t.askAdmin} onChange={async (e) => { const choice = e.target.value; if (await ask(t.askSend)) send('student/requests', { date: chosen.date, direction: r.direction, choice }); }}>
                    <option value="" disabled>{t.askAdmin}</option>
                    {trip && <option value="none">{t.noRide}</option>}
                    {options.map((i) => <option key={i.id} value={i.id}>{i.time} · {i.driver} · {i.plate}</option>)}
                  </select>
                )}
                {chosen.date === days[0].date && trip && (
                  <div className="confirm">
                    {['on_time', 'late', 'not_picked_up'].map((c) => (
                      <button key={c} aria-pressed={r.confirmation === c} disabled={!!r.confirmation}
                        onClick={async () => (await ask(t.askConfirm)) && send('student/confirm', { direction: r.direction, choice: c })}>{t[c]}</button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

export function MyVan({ t, schedule: { data, error, send } }) {
  const [changing, setChanging] = useState(''); // direction whose weekly van is being changed
  if (!data) return <Waiting t={t} error={error} />;

  return (
    <section>
      <h2>{t.mySlots}</h2>
      {error && <p className="error" role="alert">{t[error]}</p>}
      {DIRECTIONS.map((direction) => {
        const mine = data.items.find((i) => i.direction === direction && i.mine);
        const free = data.items.filter((i) => i.direction === direction && !i.mine && i.left > 0);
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
                onClick={async () => (await ask(t.askWeekly)) && (await send(`student/trips/${i.id}/join`, {})) && setChanging('')}>
                <bdi>{i.time}</bdi> <b>{i.driver}</b> <bdi>{i.plate}</bdi> <span>{i.left} {t.seatsLeft}</span>
              </motion.button>
            ))}
            {open && !free.length && <p>{t.noSlots}</p>}
          </div>
        );
      })}
    </section>
  );
}
