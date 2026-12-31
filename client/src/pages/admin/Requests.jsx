// Late change requests: approve, or reject with a reason
import { ask } from '../../ui/ask.jsx';
import { useEffect, useState } from 'react';
import { api } from '../../api.js';

export default function Requests({ t, onExpired }) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const fail = (err) => (err.status === 401 ? onExpired() : setError(err.status === 409 ? 'cannotApprove' : err.status === 422 ? 'tooLate' : 'fail'));
  const load = () => api('admin/requests').then((d) => setItems(d.items)).catch(fail);
  useEffect(() => { load(); }, []);

  async function decide(id, approve) {
    const answer = await ask(approve ? `${t.approve}?` : t.whyReject, { reason: !approve });
    if (answer === false) return; // cancelled
    const reason = approve ? '' : answer;
    setError('');
    await api(`admin/requests/${id}`, { approve, reason }, 'PATCH').catch(fail);
    load();
  }

  return (
    <section>
      <h2>{t.requests}</h2>
      {error && <p className="error" role="alert">{t[error]}</p>}
      {!items.length && <p>{t.noRequests}</p>}
      <ul className="list">
        {items.map((r) => (
          <li key={r._id}>
            <b>{r.studentId?.name}</b>
            <span>
              {r.type === 'address' && `${t.newAddress}: ${r.newAddress}`}
              {r.type === 'university' && `${t.newUni}: ${r.newUniversityId?.name}`}
              {r.type === 'schedule' && <><bdi>{r.date}</bdi> · {t[r.direction]} · {r.requestedTripId ? <bdi>{r.requestedTripId.departureTime}</bdi> : t.noRide}</>}
            </span>
            <span className="acts">
              <button className="link" onClick={() => decide(r._id, true)}>{t.approve}</button>
              <button className="link" onClick={() => decide(r._id, false)}>{t.reject}</button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
