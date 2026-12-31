// Admin screen: create a driver's login and see the company's drivers
import { useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { Plus, SteeringWheel } from '@phosphor-icons/react';
import { addDriver, listDrivers } from '../../api/drivers.js';
import { listTrips } from '../../api/trips.js';
import { byName } from './words.js';

import RowActions from '../../components/common/RowActions.jsx';

export default function Drivers({ t, onExpired }) {
  const [items, setItems] = useState(null); // null means not loaded yet
  const [error, setError] = useState('');
  const [created, setCreated] = useState(null); // login details, shown once
  const [busy, setBusy] = useState(false);
  const [rides, setRides] = useState([]);

  function fail(err) {
    if (err.status === 401) return onExpired();
    setError(err.status === 409 ? 'userTaken' : err.status === 400 ? 'driverMissing' : 'fail');
  }

  function load() {
    listDrivers().then((d) => setItems(d.items.sort(byName((x) => x.userId?.name)))).catch(fail);
    listTrips().then((d) => setRides(d.items)).catch(fail);
  }
  useEffect(load, []);

  async function submit(e) {
    e.preventDefault();
    const form = e.target;
    const data = Object.fromEntries(new FormData(form));
    setBusy(true); // stops a double tap from sending twice
    setError('');
    setCreated(null);
    try {
      const { username } = await addDriver(data);
      setCreated({ username, password: data.password });
      form.reset();
      load();
    } catch (err) {
      fail(err);
    }
    setBusy(false);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="unis">
        <div className="panel">
          <h2><SteeringWheel weight="duotone" /> {t.drivers}</h2>
          <p>{t.driverHint}</p>
          <form onSubmit={submit} autoComplete="off">
            <label>{t.fullName}<input name="name" required maxLength="80" /></label>
            <label>{t.phone}<input name="contactNumber" type="tel" required maxLength="20" dir="ltr" /></label>
            <label>{t.username}<input name="username" required pattern="[A-Za-z0-9_]{3,30}" autoCapitalize="none" dir="ltr" /></label>
            <label>{t.tempPassword}<input name="password" required minLength="8" maxLength="72" dir="ltr" /></label>
            <button className="main" disabled={busy}><Plus weight="bold" /> {busy ? t.wait : t.addDriver}</button>
          </form>
          {error && <p className="error" role="alert">{t[error]}</p>}
          {created && (
            <motion.div role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <p>{t.shareOnce}</p>
              <p dir="ltr"><b>{created.username}</b> / <b>{created.password}</b></p>
              <button className="link" onClick={() => setCreated(null)}>{t.done}</button>
            </motion.div>
          )}
        </div>

        <div>
          {!items && !error && <p>{t.loading}</p>}
          {!items && error && <button className="link" onClick={load}>{t.retry}</button>}
          {items?.length === 0 && <p>{t.noDrivers}</p>}
          <ul className="list">
            {items?.map((d) => (
              <motion.li key={d._id} layout initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}
                className={d.userId?.username === created?.username ? 'new' : ''}>
                <SteeringWheel weight="duotone" />
                <b>{d.userId?.name}</b>
                <span>
                  <bdi>{d.userId?.username}</bdi> · <bdi>{d.contactNumber}</bdi> · {d.userId?.status === 'active' ? t.active : t.inactive}
                </span>
                {/* The times this driver has been given */}
                <span>
                  {rides.filter((x) => x.isActive && x.driverId === d.userId?._id).map((x) => (
                    <a key={x._id} className="link" href="#trips">{x.departureTime} {t[x.direction]}</a>
                  ))}
                  {!rides.some((x) => x.isActive && x.driverId === d.userId?._id) && t.noTiming}
                </span>
                <RowActions t={t} path={`admin/drivers/${d._id}`} title={d.userId?.name}
                  values={{ ...d, name: d.userId?.name }} active={d.userId?.status === 'active'}
                  fields={[['name', 'fullName', { required: true }], ['contactNumber', 'phone', { required: true }], ['password', 'newTemp', { minLength: 8, maxLength: 72 }]]} onDone={load} onExpired={onExpired} />
              </motion.li>
            ))}
          </ul>
        </div>
      </div>
    </MotionConfig>
  );
}
