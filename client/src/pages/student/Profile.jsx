// Student's own profile and fee status (read only)
import { useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { CheckCircle, Clock, WarningCircle } from '@phosphor-icons/react';
import { api } from '../../api.js';

import MySchedule from './MySchedule.jsx';

const icons = { paid: CheckCircle, pending: Clock, overdue: WarningCircle };

export default function Profile({ t, user, onLogout, onExpired }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api('student/profile').then(setData).catch((err) => (err.status === 401 ? onExpired() : setFailed(true)));
  }, []);

  const late = data?.fees.filter((f) => f.status === 'overdue') ?? [];

  return (
    <MotionConfig reducedMotion="user">
      {late.length > 0 && (
        <motion.p className="late" role="alert" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <WarningCircle weight="fill" /> {t.lateNotice} <bdi>{late.map((f) => f.dueDate).join(', ')}</bdi>
        </motion.p>
      )}
      <div className="home">
        <h1>{user.name}</h1>
        {failed && <p className="error" role="alert">{t.fail}</p>}
        {!data && !failed && <p>{t.loading}</p>}
        {data && (
          <>
            <p><bdi>{user.username}</bdi> · {data.details?.universityId?.name} · {data.details?.homeAddress}</p>
            <MySchedule t={t} onExpired={onExpired} />
            <h2>{t.fees}</h2>
            {data.fees.length === 0 && <p>{t.noFee}</p>}
            <ul className="list">
              {data.fees.map((f) => {
                const Icon = icons[f.status];
                return (
                  <li key={f._id}>
                    <Icon weight="duotone" />
                    <b>{t[f.status]} · <bdi>PKR {f.amount}</bdi></b>
                    <span>{t.dueDate}: <bdi>{f.dueDate}</bdi></span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <button className="link" onClick={onLogout}>{t.logout}</button>
      </div>
    </MotionConfig>
  );
}
