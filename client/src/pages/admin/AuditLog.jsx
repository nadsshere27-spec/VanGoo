// Who changed what, and when
import { useEffect, useState } from 'react';
import { api } from '../../api.js';

export default function AuditLog({ t, onExpired }) {
  const [items, setItems] = useState(null);
  const [failed, setFailed] = useState(false);
  const load = () => {
    setFailed(false);
    api('admin/audit').then((d) => setItems(d.items)).catch((err) => (err.status === 401 ? onExpired() : setFailed(true)));
  };
  useEffect(load, []);
  const when = (date) => new Date(date).toLocaleString('en-GB', { timeZone: 'Asia/Karachi', dateStyle: 'medium', timeStyle: 'short' });

  return (
    <section>
      <h2>{t.audit}</h2>
      {failed && <button className="link" onClick={load}>{t.retry}</button>}
      {!items && !failed && <p>{t.loading}</p>}
      {items?.length === 0 && <p>{t.noAudit}</p>}
      <ul className="list">
        {items?.map((a) => (
          <li key={a._id}>
            <b>{a.actorId?.name}</b>
            <span><bdi>{a.action} · {a.entity}</bdi></span>
            <small><bdi>{when(a.createdAt)}</bdi></small>
          </li>
        ))}
      </ul>
    </section>
  );
}
