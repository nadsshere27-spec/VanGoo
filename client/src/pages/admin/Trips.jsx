// Admin screen: make trips, put students on them and drag the pickup order
import { ask } from '../../ui/ask.jsx';
import { useEffect, useState } from 'react';
import { motion, Reorder } from 'motion/react';
import { ArrowDown, ArrowUp, DotsSixVertical, Path, Plus, X } from '@phosphor-icons/react';
import * as trips from '../../api/trips.js';
import { byName } from './words.js';

const DAYS = [1, 2, 3, 4, 5, 6, 0];

export default function Trips({ t, onExpired }) {
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(''); // trip whose stops are shown
  const [order, setOrder] = useState([]);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(''); // trip being edited

  function fail(err) {
    if (err.status === 401) return onExpired();
    const known = { 'Trip is full': 'tripFull', 'Student already has a trip in this direction': 'hasTrip' };
    setError(known[err.message] ?? (err.status === 409 ? 'tripClash' : err.status === 400 ? 'checkDetails' : 'fail'));
  }
  const load = () => trips.listTrips().then((d) => setData({
    ...d,
    students: d.students.sort(byName((x) => x.userId?.name)),
    drivers: d.drivers.sort(byName((x) => x.userId?.name)),
    vehicles: d.vehicles.sort(byName((x) => x.plateNumber)),
  })).catch(fail);
  useEffect(() => { load(); }, []);

  const trip = data?.items.find((x) => x._id === open);
  useEffect(() => setOrder(trip?.stops.map((s) => s.studentId) ?? []), [data, open]);

  // Sends one change, then shows what the server really saved
  async function run(change) {
    setError('');
    try { await change(); } catch (err) { fail(err); }
    await load();
  }

  // The server picks the van; its card then opens
  function auto(e) {
    e.preventDefault();
    const { studentId, slot } = Object.fromEntries(new FormData(e.target));
    const [direction, departureTime] = slot.split('|');
    run(async () => setOpen((await trips.autoRider({ studentId, direction, departureTime })).tripId));
  }
  const slots = [...new Set(data?.items.filter((x) => x.isActive).map((x) => `${x.direction}|${x.departureTime}`))];

  function submit(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    run(async () => {
      await trips.addTrip({ ...Object.fromEntries(form), operatingDays: form.getAll('days').map(Number) });
      e.target.reset();
    });
  }

  function change(e, id) {
    e.preventDefault();
    const form = new FormData(e.target);
    run(async () => {
      await trips.editTrip(id, { ...Object.fromEntries(form), operatingDays: form.getAll('days').map(Number) });
      setEditing('');
    });
  }

  const save = (ids) => { setOrder(ids); run(() => trips.saveOrder(open, ids)); };
  function move(i, step) {
    const ids = [...order];
    [ids[i], ids[i + step]] = [ids[i + step], ids[i]];
    save(ids);
  }

  const vehicle = (id) => data.vehicles.find((v) => v._id === id);
  const driver = (id) => data.drivers.find((d) => d.userId?._id === id)?.userId;
  const student = (id) => data.students.find((s) => s.userId?._id === id);
  const riders = (x) => x.stops.length;

  return (
    <div className="unis">
      <div className="panel">
        <h2><Path weight="duotone" /> {t.trips}</h2>
        <form onSubmit={submit}>
          <label>{t.direction}
            <select name="direction"><option value="to_university">{t.to_university}</option><option value="from_university">{t.from_university}</option></select>
          </label>
          <label>{t.departs}<input name="departureTime" type="time" required /></label>
          <label>{t.ends}<input name="endTime" type="time" required /></label>
          <label>{t.vehicles}
            <select name="vehicleId" required>{data?.vehicles.filter((v) => v.isActive).map((v) => <option key={v._id} value={v._id}>{v.plateNumber} ({v.seats})</option>)}</select>
          </label>
          <label>{t.driver}
            <select name="driverId" required>{data?.drivers.filter((d) => d.userId?.status === 'active').map((d) => <option key={d._id} value={d.userId._id}>{d.userId.name}</option>)}</select>
          </label>
          <fieldset className="days"><legend>{t.days}</legend>
            {DAYS.map((d) => <label key={d}><input type="checkbox" name="days" value={d} defaultChecked={d !== 0} />{t.weekdays[d]}</label>)}
          </fieldset>
          <button className="main"><Plus weight="bold" /> {t.addTrip}</button>
        </form>
        {error && <p className="error" role="alert">{t[error]}</p>}
      </div>

      <div>
        {!data && <p>{t.loading}</p>}
        {data?.items.length === 0 && <p>{t.noTrips}</p>}
        {error && <p className="error" role="alert">{t[error]}</p>}
        {slots.length > 0 && (
          <form className="auto" onSubmit={auto}>
            <select name="studentId" required aria-label={t.addStudent}>
              <option value="">{t.addStudent}</option>
              {data.students.filter((s) => s.userId?.status === 'active').map((s) => <option key={s._id} value={s.userId._id}>{s.userId.name} · {s.area}</option>)}
            </select>
            <select name="slot" aria-label={t.departs}>
              {slots.map((v) => <option key={v} value={v}>{t[v.split('|')[0]]} {v.split('|')[1]}</option>)}
            </select>
            <button className="main">{t.giveVan}</button>
          </form>
        )}
        <ul className="list">
          {data?.items.map((x) => {
            const v = vehicle(x.vehicleId);
            const flagged = !v?.isActive || driver(x.driverId)?.status !== 'active';
            const free = data.students.filter((s) => s.userId?.status === 'active' && !x.stops.some((p) => p.studentId === s.userId._id));
            return (
              <motion.li key={x._id} layout className="trip">
                <button className="head" aria-expanded={open === x._id} onClick={() => setOpen(open === x._id ? '' : x._id)}>
                  <b dir="ltr">{x.departureTime} - {x.endTime}</b>
                  <span>{t[x.direction]} · {v?.plateNumber} · {driver(x.driverId)?.name} · {x.operatingDays.map((d) => t.weekdays[d]).join(' ')}</span>
                  {/* One square per seat; taken seats pop in */}
                  <span className="seats" role="img" aria-label={`${riders(x)} / ${v?.seats}`}>
                    {Array.from({ length: v?.seats ?? 0 }, (_, i) => (
                      <motion.i key={`${i}${i < riders(x)}`} className={i < riders(x) ? 'taken' : ''} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.02 }} />
                    ))}
                  </span>
                  <span>{riders(x)} / {v?.seats} {flagged && <em>{t.needsAttention}</em>}</span>
                </button>
                <button className="link" onClick={() => run(() => trips.setTripActive(x._id, !x.isActive))}>{x.isActive ? t.active : t.inactive}</button>
                <button className="link" aria-expanded={editing === x._id} onClick={() => setEditing(editing === x._id ? '' : x._id)}>{t.editTrip}</button>
                <button className="link" onClick={async () => (await ask(`${x.departureTime} - ${t.askDeleteTrip} ${riders(x)}`)) && run(() => trips.deleteTrip(x._id))}>{t.remove}</button>
                {editing === x._id && (
                  <form className="trip-edit" onSubmit={(e) => change(e, x._id)}>
                    <label>{t.departs}<input name="departureTime" type="time" defaultValue={x.departureTime} required /></label>
                    <label>{t.ends}<input name="endTime" type="time" defaultValue={x.endTime} required /></label>
                    <label>{t.driver}
                      <select name="driverId" defaultValue={x.driverId}>{data.drivers.filter((d) => d.userId?.status === 'active').map((d) => <option key={d._id} value={d.userId._id}>{d.userId.name}</option>)}</select>
                    </label>
                    <label>{t.vehicles}
                      <select name="vehicleId" defaultValue={x.vehicleId}>{data.vehicles.filter((v) => v.isActive).map((v) => <option key={v._id} value={v._id}>{v.plateNumber} ({v.seats})</option>)}</select>
                    </label>
                    <fieldset className="days"><legend>{t.days}</legend>
                      {DAYS.map((d) => <label key={d}><input type="checkbox" name="days" value={d} defaultChecked={x.operatingDays.includes(d)} />{t.weekdays[d]}</label>)}
                    </fieldset>
                    <button className="main">{t.saveChanges}</button>
                  </form>
                )}

                {open === x._id && (
                  <motion.div className="stops" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
                    <select value="" aria-label={t.addStudent} onChange={(e) => run(() => trips.addRider(x._id, e.target.value))}>
                      <option value="" disabled>{t.addStudent}</option>
                      {free.map((s) => <option key={s._id} value={s.userId._id}>{s.userId.name}</option>)}
                    </select>
                    {/* The route line runs through the stops in pickup order */}
                    <Reorder.Group axis="y" values={order} onReorder={setOrder} className="route">
                      {order.map((id, i) => (
                        <Reorder.Item key={id} value={id} onDragEnd={() => save(order)} whileDrag={{ scale: 1.03 }}>
                          <motion.i layout>{i + 1}</motion.i>
                          <DotsSixVertical aria-hidden />
                          <div>
                            <b>{student(id)?.userId.name}</b>
                            <small>{student(id)?.area} · {student(id)?.universityId?.name}</small>
                            <small>{student(id)?.homeAddress}</small>
                            {x.stops.find((s) => s.studentId === id)?.needsPosition && <em>{t.newStop}</em>}
                          </div>
                          <button aria-label={t.up} disabled={!i} onClick={() => move(i, -1)}><ArrowUp /></button>
                          <button aria-label={t.down} disabled={i === order.length - 1} onClick={() => move(i, 1)}><ArrowDown /></button>
                          <button aria-label={t.removeStop} onClick={() => run(() => trips.removeRider(x._id, id))}><X /></button>
                        </Reorder.Item>
                      ))}
                    </Reorder.Group>
                  </motion.div>
                )}
              </motion.li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
