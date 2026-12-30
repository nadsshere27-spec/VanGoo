// Student home: read-only profile, week, fees and a message box to the admin
import { useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { GraduationCap, House, IdentificationCard, MapPin, PaperPlaneTilt, Phone, WarningCircle } from '@phosphor-icons/react';
import { api } from '../../api.js';
import MySchedule from './MySchedule.jsx';
import './profile.css';

export default function Profile({ t, user, onLogout, onExpired }) {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('');
  const fail = (err) => (err.status === 401 ? onExpired() : setStatus(err.status === 429 ? 'waitReply' : 'fail'));
  useEffect(() => { api('student/profile').then(setData).catch(fail); }, []);

  async function send(e) {
    e.preventDefault();
    const form = e.target;
    try {
      await api('student/messages', Object.fromEntries(new FormData(form)));
      form.reset();
      setStatus('sent');
    } catch (err) { fail(err); }
  }

  const d = data?.details;
  const late = data?.fees.filter((f) => f.status === 'overdue') ?? [];
  const facts = [[IdentificationCard, 'username', user.username], [Phone, 'phone', d?.contactNumber], [GraduationCap, 'university', d?.universityId?.name], [MapPin, 'area', d?.area], [House, 'homeAddress', d?.homeAddress]];

  return (
    <MotionConfig reducedMotion="user">
      <div className="me">
        <div className="sparkles" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 100}%`, animationDelay: `${(i % 6) * 0.5}s` }} />)}</div>
        {late.length > 0 && <p className="late" role="alert"><WarningCircle weight="fill" /> {t.lateNotice} <bdi>{late.map((f) => f.dueDate).join(', ')}</bdi></p>}
        <motion.header className="card hero" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
          <motion.span className="avatar" initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring' }}>
            {user.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}
          </motion.span>
          <h1>{user.name}</h1>
          <dl>
            {facts.map(([Icon, label, value], i) => (
              <motion.div key={label} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.07 }}>
                <dt><Icon weight="duotone" /> {t[label]}</dt><dd><bdi>{value}</bdi></dd>
              </motion.div>
            ))}
          </dl>
        </motion.header>

        <MySchedule t={t} onExpired={onExpired} />

        <section className="card">
          <h2>{t.fees}</h2>
          {data?.fees.length === 0 && <p>{t.noFee}</p>}
          {data?.fees.map((f) => (
            <p key={f._id} className={`fee ${f.status}`}><b>{t[f.status]}</b> <bdi>PKR {f.amount}</bdi> <span>{t.dueDate}: <bdi>{f.dueDate}</bdi></span></p>
          ))}
        </section>

        <form className="card" onSubmit={send}>
          <h2>{t.tellAdmin}</h2>
          <textarea name="message" required maxLength="500" rows="3" aria-label={t.tellAdmin} />
          <button className="main"><PaperPlaneTilt weight="bold" /> {t.send}</button>
          {status && <p role="status">{t[status]}</p>}
        </form>
        <button className="link" onClick={onLogout}>{t.logout}</button>
      </div>
    </MotionConfig>
  );
}
