// Admin screen: create a student's profile, login and first fee in one step
import { useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { Plus, Student } from '@phosphor-icons/react';
import { addStudent, listFees, listStudents } from '../../api/students.js';
import { listUniversities } from '../../api/universities.js';
import { listTrips } from '../../api/trips.js';
import Schedule from './Schedule.jsx';
import { byName } from './words.js';

// name, label, extra input settings
const inputs = [
  ['name', 'fullName', { required: true, maxLength: 80 }],
  ['contactNumber', 'phone', { required: true, type: 'tel', dir: 'ltr' }],
  ['email', 'email', { type: 'email', dir: 'ltr' }],
  ['homeAddress', 'homeAddress', { required: true, maxLength: 200 }],
  ['area', 'area', { required: true, list: 'areas', maxLength: 60 }],
  ['landmark', 'landmark', { maxLength: 100 }],
  ['feeAmount', 'fee', { required: true, type: 'number', min: 0, step: 1, dir: 'ltr' }],
  ['dueDate', 'dueDate', { required: true, type: 'date', defaultValue: nextTenth() }],
  ['username', 'username', { required: true, pattern: '[A-Za-z0-9_]{3,30}', autoCapitalize: 'none', dir: 'ltr' }],
  ['password', 'tempPassword', { required: true, minLength: 8, maxLength: 72, dir: 'ltr' }],
];

// Suggestions only; the admin can type any other area
const AREAS = ['Civil Lines', 'Housing Colony', 'Qazi Park', 'Joianwala Road', 'College Road', 'Rehman City', 'Sharaqpur Road', 'Gujranwala Road'];

import RowActions from '../../components/common/RowActions.jsx';

import { nextTenth } from '../../utils/dates.js';

export default function Students({ t, onExpired }) {
  const [data, setData] = useState(null); // students, universities and fees
  const [error, setError] = useState('');
  const [created, setCreated] = useState(null); // login details, shown once
  const [busy, setBusy] = useState(false);
  const [planning, setPlanning] = useState(''); // student whose schedule is open

  function fail(err) {
    if (err.status === 401) return onExpired();
    setError(err.status === 409 ? 'userTaken' : err.status === 400 ? 'studentMissing' : 'fail');
  }

  function load() {
    Promise.all([listStudents(), listUniversities(), listFees(), listTrips()])
      .then(([s, u, f, r]) => setData({
        students: s.items.sort(byName((x) => x.userId?.name)), unis: u.items.sort(byName((x) => x.name)), fees: f.items, rides: r,
      }))
      .catch(fail);
  }
  useEffect(load, []);

  async function submit(e) {
    e.preventDefault();
    const form = e.target;
    const values = Object.fromEntries(new FormData(form));
    setBusy(true); // stops a double tap from sending twice
    setError('');
    setCreated(null);
    try {
      const { username } = await addStudent(values);
      setCreated({ username, password: values.password });
      form.reset();
      load();
    } catch (err) {
      fail(err);
    }
    setBusy(false);
  }

  const uniName = (id) => data.unis.find((u) => u._id === id)?.name;
  // The newest month's fee for one student
  const feeOf = (id) => data.fees.filter((f) => f.studentId === id).sort((a, b) => b.period.localeCompare(a.period))[0];

  return (
    <MotionConfig reducedMotion="user">
      <div className="unis">
        <div className="panel">
          <h2><Student weight="duotone" /> {t.students}</h2>
          <p>{t.studentHint}</p>
          <datalist id="areas">{AREAS.map((a) => <option key={a} value={a} />)}</datalist>
          <form onSubmit={submit} autoComplete="off">
            <label>{t.university}
              <select name="universityId" required defaultValue="">
                <option value="" disabled>{t.choose}</option>
                {data?.unis.filter((u) => u.isActive).map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
              </select>
            </label>
            {inputs.map(([name, label, settings]) => (
              <label key={name}>{t[label]}<input name={name} {...settings} /></label>
            ))}
            <button className="main" disabled={busy}><Plus weight="bold" /> {busy ? t.wait : t.addStudent}</button>
          </form>
          {error && <p className="error" role="alert">{t[error]}</p>}
          {created && (
            <motion.div role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <p>{t.shareStudent}</p>
              <p dir="ltr"><b>{created.username}</b> / <b>{created.password}</b></p>
              <button className="link" onClick={() => setCreated(null)}>{t.done}</button>
            </motion.div>
          )}
        </div>

        <div>
          {!data && !error && <p>{t.loading}</p>}
          {!data && error && <button className="link" onClick={load}>{t.retry}</button>}
          {data?.students.length === 0 && <p>{t.noStudents}</p>}
          <ul className="list">
            {data?.students.map((s) => {
              const fee = feeOf(s.userId?._id);
              return (
                <motion.li key={s._id} layout initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}
                  className={s.userId?.username === created?.username ? 'new' : ''}>
                  <Student weight="duotone" />
                  <b>{s.userId?.name}{s.userId?.status !== 'active' && ` (${t.inactive})`}</b>
                  <span>
                    <bdi>{s.userId?.username}</bdi> · {uniName(s.universityId)} · {s.homeAddress} ·{' '}
                    {fee ? <><bdi>PKR {fee.amount}</bdi> ({t[fee.status]})</> : t.noFee}
                  </span>
                  <RowActions t={t} path={`admin/students/${s._id}`} title={s.userId?.name}
                  values={{ ...s, name: s.userId?.name }} active={s.userId?.status === 'active'}
                  fields={[['name', 'fullName', { required: true }], ['contactNumber', 'phone', { required: true }], ['homeAddress', 'homeAddress', { required: true }], ['area', 'area', { list: 'areas' }], ['landmark', 'landmark', {}], ['email', 'email', { type: 'email' }], ['password', 'newTemp', { minLength: 8, maxLength: 72 }]]} onDone={load} onExpired={onExpired} />
                {s.userId?.status === 'active' && (
                  <button className="link" aria-expanded={planning === s._id} onClick={() => setPlanning(planning === s._id ? '' : s._id)}>{t.schedule}</button>
                )}
                {planning === s._id && (
                  <Schedule t={t} studentId={s.userId._id} trips={data.rides.items} drivers={data.rides.drivers}
                    week={data.rides.schedules.find((w) => w.studentId === s.userId._id)} onDone={load} onExpired={onExpired} />
                )}
              </motion.li>
              );
            })}
          </ul>
        </div>
      </div>
    </MotionConfig>
  );
}
