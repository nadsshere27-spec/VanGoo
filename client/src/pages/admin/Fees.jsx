// Admin screen: add a month's fee and correct its amount or status
import { useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { Money, Plus } from '@phosphor-icons/react';
import { addFee, editFee, listFees } from '../../api/fees.js';
import { listStudents } from '../../api/students.js';

import { byName } from './words.js';
import { nextTenth } from '../../utils/dates.js';

export default function Fees({ t, onExpired }) {
  const [data, setData] = useState(null); // fees and students
  const [open, setOpen] = useState(''); // id of the record being edited
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function fail(err) {
    if (err.status === 401) return onExpired();
    setError(err.status === 409 ? 'feeExists' : err.status === 400 ? 'checkDetails' : 'fail');
  }

  function load() {
    Promise.all([listFees(), listStudents()])
      .then(([f, s]) => {
        const students = s.items.sort(byName((x) => x.userId?.name));
        const name = (fee) => students.find((x) => x.userId?._id === fee.studentId)?.userId.name;
        // A to Z by student, and each student's newest month first
        setData({ fees: f.items.sort((a, b) => byName(name)(a, b) || b.period.localeCompare(a.period)), students });
      })
      .catch(fail);
  }
  useEffect(load, []);

  // Sends one form; a double tap cannot send twice
  async function submit(e, send) {
    e.preventDefault();
    const form = e.target;
    setBusy(true);
    setError('');
    try {
      await send(Object.fromEntries(new FormData(form)));
      form.reset();
      setOpen('');
      load();
    } catch (err) {
      fail(err);
    }
    setBusy(false);
  }

  const nameOf = (id) => data.students.find((s) => s.userId?._id === id)?.userId.name;
  const amountInput = { name: 'amount', type: 'number', min: 0, step: 1, required: true, dir: 'ltr' };

  return (
    <MotionConfig reducedMotion="user">
      <div className="unis">
        <div className="panel">
          <h2><Money weight="duotone" /> {t.fees}</h2>
          <p>{t.feeHint}</p>
          <form onSubmit={(e) => submit(e, addFee)}>
            <label>{t.student}
              <select name="studentId" required defaultValue="">
                <option value="" disabled>{t.choose}</option>
                {data?.students.map((s) => <option key={s._id} value={s.userId?._id}>{s.userId?.name}</option>)}
              </select>
            </label>
            <label>{t.fee}<input {...amountInput} /></label>
            <label>{t.dueDate}<input name="dueDate" type="date" required defaultValue={nextTenth()} /></label>
            <button className="main" disabled={busy}><Plus weight="bold" /> {busy ? t.wait : t.addFee}</button>
          </form>
          {error && <p className="error" role="alert">{t[error]}</p>}
        </div>

        <div>
          {!data && !error && <p>{t.loading}</p>}
          {!data && error && <button className="link" onClick={load}>{t.retry}</button>}
          {data?.fees.length === 0 && <p>{t.noFees}</p>}
          <ul className="list">
            {data?.fees.map((f) => (
              <motion.li key={f._id} layout initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}>
                <Money weight="duotone" />
                <b>{nameOf(f.studentId)}</b>
                <span><bdi>{f.period}</bdi> · <bdi>PKR {f.amount}</bdi> · {t[f.status]} · <bdi>{f.dueDate}</bdi></span>
                <div className="actions">
                  {f.status !== 'paid' && (
                    <button className="link" disabled={busy} onClick={(e) => confirm(`${nameOf(f.studentId)}: ${t.askPaid}`)
                      && submit({ preventDefault() {}, target: document.createElement('form') }, () => editFee(f._id, { status: 'paid' }))}>
                      {t.markPaid}
                    </button>
                  )}
                  <button className="link" onClick={() => setOpen(open === f._id ? '' : f._id)}>
                    {open === f._id ? t.cancel : t.edit}
                  </button>
                  {open === f._id && (
                    <form onSubmit={(e) => submit(e, async (values) => confirm(t.askSave) && editFee(f._id, values))}>
                      <label>{t.fee}<input {...amountInput} defaultValue={f.amount} /></label>
                      <label>{t.status}
                        <select name="status" defaultValue={f.status}>
                          {['pending', 'paid', 'overdue'].map((s) => <option key={s} value={s}>{t[s]}</option>)}
                        </select>
                      </label>
                      <button className="main" disabled={busy}>{t.saveChanges}</button>
                    </form>
                  )}
                </div>
              </motion.li>
            ))}
          </ul>
        </div>
      </div>
    </MotionConfig>
  );
}
