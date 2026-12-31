// Fees screen: month summary, status tabs, mark paid with undo, and edit
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, MotionConfig } from 'motion/react';
import { addFee, editFee, listFees } from '../../api/fees.js';
import { listStudents } from '../../api/students.js';
import { nextTenth } from '../../utils/dates.js';
import './fees.css';

// This page keeps its own words, so no other file has to change
const words = {
  en: { title: 'Fees', got: 'Received', left: 'still to collect', all: 'All', pending: 'Pending', overdue: 'Overdue', paid: 'Paid',
    due: 'Due', pay: 'Mark paid', edit: 'Edit', sure: 'Has this fee been received?', yes: 'Confirm paid', cancel: 'Cancel',
    save: 'Save changes', saving: 'Saving', amount: 'Amount (PKR)', status: 'Status', student: 'Student', choose: 'Choose',
    date: 'Due date', add: 'Add fee', undo: 'Undo', done: 'Marked paid', none: 'No fees here.', retry: 'Try again',
    fail: 'Could not save. Check the connection and try again.', exists: 'This student already has a fee for that month.' },
  ur: { title: 'فیس', got: 'وصول شدہ', left: 'وصول ہونا باقی', all: 'سب', pending: 'باقی', overdue: 'تاخیر', paid: 'ادا شدہ',
    due: 'آخری تاریخ', pay: 'ادا شدہ کریں', edit: 'ترمیم', sure: 'کیا یہ فیس وصول ہو گئی؟', yes: 'تصدیق کریں', cancel: 'منسوخ',
    save: 'محفوظ کریں', saving: 'محفوظ ہو رہا ہے', amount: 'رقم (روپے)', status: 'حالت', student: 'طالب علم', choose: 'چنیں',
    date: 'آخری تاریخ', add: 'فیس شامل کریں', undo: 'واپس لیں', done: 'ادا شدہ ہو گئی', none: 'کوئی فیس نہیں۔', retry: 'دوبارہ کوشش کریں',
    fail: 'محفوظ نہیں ہو سکا۔ کنکشن چیک کریں۔', exists: 'اس مہینے کی فیس پہلے سے موجود ہے۔' },
};
const money = (n) => `PKR ${n.toLocaleString('en-US')}`;

// A button that sinks when pressed and springs back
const Press = ({ kind = '', ...props }) => (
  <motion.button type="button" className={`fx-btn ${kind}`} whileTap={{ y: 5, boxShadow: '0 0px 0 var(--edge)' }}
    transition={{ type: 'spring', stiffness: 600, damping: 18 }} {...props} />
);

export default function Fees({ onExpired }) {
  const lang = document.documentElement.lang === 'ur' ? 'ur' : 'en';
  const w = words[lang];
  const [data, setData] = useState(null); // fees and students
  const [tab, setTab] = useState('all');
  const [sheet, setSheet] = useState(null); // { fee, mode: 'pay' or 'edit' }
  const [undo, setUndo] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const date = (value, options) => new Date(`${value}T00:00:00`).toLocaleDateString(lang === 'ur' ? 'ur-PK' : 'en-GB', options);

  function fail(err) {
    if (err.status === 401) return onExpired();
    setError(err.status === 409 ? w.exists : w.fail);
  }
  async function load() {
    try {
      const [f, s] = await Promise.all([listFees(), listStudents()]);
      setData({ fees: f.items.sort((a, b) => b.period.localeCompare(a.period)), students: s.items });
    } catch (err) {
      fail(err);
    }
  }
  useEffect(() => { load(); }, []);

  // The undo message leaves after a few seconds
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 5000);
    return () => clearTimeout(timer);
  }, [undo]);

  // Saves one change; returns true only when the server accepted it
  async function run(change) {
    setBusy(true);
    setError('');
    let ok = false;
    try {
      await change();
      await load();
      ok = true;
    } catch (err) {
      fail(err);
    }
    setBusy(false);
    return ok;
  }

  const nameOf = (id) => data.students.find((s) => s.userId?._id === id)?.userId.name ?? '';
  const sum = (list) => list.reduce((total, f) => total + f.amount, 0);

  async function confirmSheet(e) {
    e.preventDefault();
    const { fee, mode } = sheet;
    const change = mode === 'pay' ? { status: 'paid' } : Object.fromEntries(new FormData(e.target));
    if (!(await run(() => editFee(fee._id, change)))) return;
    setSheet(null);
    if (mode === 'pay') setUndo(fee);
  }
  async function addNew(e) {
    e.preventDefault();
    const form = e.target;
    if (await run(() => addFee(Object.fromEntries(new FormData(form))))) form.reset();
  }

  const month = data?.fees[0]?.period;
  const current = data?.fees.filter((f) => f.period === month) ?? [];
  const received = sum(current.filter((f) => f.status === 'paid'));
  const share = sum(current) ? received / sum(current) : 0;
  const shown = data?.fees.filter((f) => tab === 'all' || f.status === tab) ?? [];

  return (
    <MotionConfig reducedMotion="user">
      <div className="unis fx">
        <div className="panel">
          <h2>{w.add}</h2>
          <form onSubmit={addNew}>
            <label>{w.student}
              <select name="studentId" required defaultValue="">
                <option value="" disabled>{w.choose}</option>
                {data?.students.map((s) => <option key={s._id} value={s.userId?._id}>{s.userId?.name}</option>)}
              </select>
            </label>
            <label>{w.amount}<input name="amount" type="number" min="0" step="1" required dir="ltr" /></label>
            <label>{w.date}<input name="dueDate" type="date" required defaultValue={nextTenth()} /></label>
            <button className="main" disabled={busy}>{busy ? w.saving : w.add}</button>
            {error && <p className="error" role="alert">{error}</p>}
          </form>
        </div>

        <section className="fx-hero">
          <span>{w.title} {month && `· ${date(`${month}-01`, { month: 'long', year: 'numeric' })}`}</span>
          <motion.b key={received} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}><bdi>{money(received)}</bdi></motion.b>
          <div className="fx-track"><motion.i initial={{ width: 0 }} animate={{ width: `${share * 100}%` }} transition={{ type: 'spring', bounce: 0.25, duration: 0.9 }} /></div>
          <span>{w.got} · <bdi>{money(sum(current) - received)}</bdi> {w.left}</span>
        </section>

        <div className="fx-tabs">
          {['all', 'pending', 'overdue', 'paid'].map((key) => (
            <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>
              {tab === key && <motion.i layoutId="fee-tab" />}
              <span>{w[key]}</span>
            </button>
          ))}
        </div>

        {error && !sheet && <p className="error" role="alert">{error} <button className="link" onClick={() => { setError(''); load(); }}>{w.retry}</button></p>}
        {!data && !error && <div className="fx-wait"><i /><i /><i /></div>}
        {data && shown.length === 0 && <p>{w.none}</p>}

        <ul className="list">
          {shown.map((f) => (
            <motion.li key={f._id} layout="position" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <span className="fx-avatar" aria-hidden="true">{nameOf(f.studentId).split(' ').slice(0, 2).map((p) => p[0]).join('')}</span>
              <div className="fx-who"><b>{nameOf(f.studentId)}</b><small>{w.due} {date(f.dueDate, { day: 'numeric', month: 'short', year: 'numeric' })}</small></div>
              <bdi className="fx-amount">{money(f.amount)}</bdi>
              <span className={`fx-chip ${f.status}`}>{w[f.status]}</span>
              <div className="fx-actions">
                {f.status !== 'paid' && <Press kind="pay" onClick={() => setSheet({ fee: f, mode: 'pay' })}>{w.pay}</Press>}
                <Press kind="edit" onClick={() => setSheet({ fee: f, mode: 'edit' })}>{w.edit}</Press>
              </div>
            </motion.li>
          ))}
        </ul>

        {createPortal(
          <>
            {sheet && (
              <div className="fx-shade" onClick={(e) => e.target === e.currentTarget && setSheet(null)}>
                <motion.form className="fx-sheet" role="dialog" aria-modal="true" onSubmit={confirmSheet}
                  initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                  <h2>{nameOf(sheet.fee.studentId)}</h2>
                  {sheet.mode === 'pay' ? <p>{w.sure} <bdi>{money(sheet.fee.amount)}</bdi></p> : (
                    <>
                      <label>{w.amount}<input name="amount" type="number" min="0" step="1" required dir="ltr" defaultValue={sheet.fee.amount} /></label>
                      <label>{w.status}
                        <select name="status" defaultValue={sheet.fee.status}>
                          {['pending', 'paid', 'overdue'].map((s) => <option key={s} value={s}>{w[s]}</option>)}
                        </select>
                      </label>
                    </>
                  )}
                  {error && <p className="error" role="alert">{error}</p>}
                  <div>
                    <Press onClick={() => setSheet(null)}>{w.cancel}</Press>
                    <Press kind="pay" type="submit" disabled={busy}>{busy ? w.saving : sheet.mode === 'pay' ? w.yes : w.save}</Press>
                  </div>
                </motion.form>
              </div>
            )}
            {undo && (
              <motion.div className="fx-toast" role="status" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                <span>{w.done}</span>
                <button disabled={busy} onClick={async () => (await run(() => editFee(undo._id, { status: undo.status }))) && setUndo(null)}>{w.undo}</button>
              </motion.div>
            )}
          </>,
          document.body,
        )}
      </div>
    </MotionConfig>
  );
}
