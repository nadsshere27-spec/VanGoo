// Admin screen: add a university and see the company's list
import { useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { GraduationCap, Plus } from '@phosphor-icons/react';
import { addUniversity, listUniversities } from '../../api/universities.js';

import RowActions from '../../components/common/RowActions.jsx';

export default function Universities({ t, onExpired }) {
  const [items, setItems] = useState(null); // null means not loaded yet
  const [error, setError] = useState('');
  const [added, setAdded] = useState(''); // name just added; its row is highlighted
  const [busy, setBusy] = useState(false);

  // Turns a status code into a message; an ended session goes back to the start
  function fail(err) {
    if (err.status === 401) return onExpired();
    setError(err.status === 409 ? 'exists' : err.status === 400 ? 'missing' : 'fail');
  }

  function load() {
    setError('');
    listUniversities()
      .then((d) => setItems(d.items.sort((a, b) => a.name.localeCompare(b.name))))
      .catch(fail);
  }
  useEffect(load, []);

  async function submit(e) {
    e.preventDefault();
    const form = e.target;
    setBusy(true); // stops a double tap from sending twice
    setError('');
    setAdded('');
    try {
      const data = Object.fromEntries(new FormData(form));
      await addUniversity(data);
      form.reset();
      setAdded(data.name.trim());
      load();
    } catch (err) {
      fail(err);
    }
    setBusy(false);
  }

  return (
    // Movement is switched off for people who ask their device for reduced motion
    <MotionConfig reducedMotion="user">
      <div className="unis">
        <motion.div className="panel" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <h2><GraduationCap weight="duotone" /> {t.unis}</h2>
          <p>{t.uniHint}</p>
          <form onSubmit={submit}>
            <label>{t.uniName}<input name="name" required maxLength="100" /></label>
            <label>{t.address}<input name="address" required maxLength="200" /></label>
            <motion.button className="main" disabled={busy} whileTap={{ scale: 0.97 }}>
              <Plus weight="bold" /> {busy ? t.wait : t.add}
            </motion.button>
          </form>
          {error && <p className="error" role="alert">{t[error]}</p>}
          {added && <p role="status">{t.added}</p>}
        </motion.div>

        <div>
          {!items && !error && <p>{t.loading}</p>}
          {!items && error && <button className="link" onClick={load}>{t.retry}</button>}
          {items?.length === 0 && <p>{t.none}</p>}
          <ul className="list">
            {items?.map((u) => (
              // A new row slides in and the others make room; it stays highlighted
              <motion.li key={u._id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                className={u.name === added ? 'new' : ''}>
                <GraduationCap weight="duotone" />
                <b>{u.name}</b><span>{u.address}</span>
                {!u.isActive && <span>{t.inactive}</span>}
                <RowActions t={t} path={`admin/universities/${u._id}`} title={u.name} values={u} active={u.isActive}
                  fields={[['name', 'uniName', { required: true }], ['address', 'address', { required: true }]]}
                  removable onDone={load} onExpired={onExpired} />
              </motion.li>
            ))}
          </ul>
        </div>
      </div>
    </MotionConfig>
  );
}
