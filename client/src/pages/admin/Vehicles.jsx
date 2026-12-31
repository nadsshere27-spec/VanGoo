// Admin screen: add buses and vans, and switch them active or inactive
import { useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { Bus, Plus, Van } from '@phosphor-icons/react';
import { addVehicle, listVehicles } from '../../api/vehicles.js';
import { byName } from './words.js';

import RowActions from '../../components/common/RowActions.jsx';

export default function Vehicles({ t, onExpired }) {
  const [items, setItems] = useState(null); // null means not loaded yet
  const [error, setError] = useState('');
  const [added, setAdded] = useState(''); // plate just added
  const [busy, setBusy] = useState(false);

  function fail(err) {
    if (err.status === 401) return onExpired();
    setError(err.status === 409 ? 'plateExists' : err.status === 400 ? 'vehicleMissing' : 'fail');
  }

  function load() {
    listVehicles().then((d) => setItems(d.items.sort(byName((x) => x.plateNumber)))).catch(fail);
  }
  useEffect(load, []);

  // Runs one change at a time, so a double tap cannot send twice
  async function run(change) {
    setBusy(true);
    setError('');
    try {
      await change();
      load();
    } catch (err) {
      fail(err);
    }
    setBusy(false);
  }

  function submit(e) {
    e.preventDefault();
    const form = e.target;
    const data = Object.fromEntries(new FormData(form));
    setAdded('');
    run(async () => {
      await addVehicle(data);
      form.reset();
      setAdded(data.plateNumber.trim().toUpperCase());
    });
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="unis">
        <div className="panel">
          <h2><Van weight="duotone" /> {t.vehicles}</h2>
          <p>{t.vehicleHint}</p>
          <form onSubmit={submit}>
            <label>{t.plate}<input name="plateNumber" required maxLength="20" dir="ltr" /></label>
            <label>{t.type}
              <select name="type"><option value="van">{t.van}</option><option value="bus">{t.bus}</option></select>
            </label>
            <label>{t.seats}<input name="seats" type="number" required min="1" max="80" step="1" /></label>
            <button className="main" disabled={busy}><Plus weight="bold" /> {busy ? t.wait : t.addVehicle}</button>
          </form>
          {error && <p className="error" role="alert">{t[error]}</p>}
          {added && (
            // A small van drives across the panel after a successful save
            <div role="status">
              <p>{t.vehicleAdded}</p>
              <motion.div key={added} initial={{ x: '-40%' }} animate={{ x: '40%' }} transition={{ duration: 1.1 }}>
                <Van size={40} weight="fill" />
              </motion.div>
            </div>
          )}
        </div>

        <div>
          {!items && !error && <p>{t.loading}</p>}
          {!items && error && <button className="link" onClick={load}>{t.retry}</button>}
          {items?.length === 0 && <p>{t.noVehicles}</p>}
          <ul className="list">
            {items?.map((v) => {
              const Icon = v.type === 'bus' ? Bus : Van;
              return (
                <motion.li key={v._id} layout initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}
                  className={v.plateNumber === added ? 'new' : ''}>
                  <Icon weight="duotone" />
                  <b dir="ltr">{v.plateNumber}</b>
                  <span>{t[v.type]} · {t.seats}: {v.seats} · {v.isActive ? t.active : t.inactive}</span>
                  <RowActions t={t} path={`admin/vehicles/${v._id}`} title={v.plateNumber} values={v} active={v.isActive}
                    fields={[['plateNumber', 'plate', { required: true }], ['seats', 'seats', { type: 'number', min: 1, required: true }]]}
                    removable onDone={load} onExpired={onExpired} />
                </motion.li>
              );
            })}
          </ul>
        </div>
      </div>
    </MotionConfig>
  );
}
