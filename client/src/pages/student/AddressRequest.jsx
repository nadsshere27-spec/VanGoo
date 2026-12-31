// Ask the admin to change the home address or university
import { useEffect, useState } from 'react';
import { api } from '../../api.js';

export default function AddressRequest({ t, onExpired }) {
  const [data, setData] = useState(null);
  const [note, setNote] = useState('');
  const fail = (err) => (err.status === 401 ? onExpired() : setNote(err.status === 429 ? 'waitReply' : 'fail'));
  const load = () => api('student/profile-requests').then(setData).catch(fail);
  useEffect(() => { load(); }, []);

  async function ask(e, type) {
    e.preventDefault();
    const form = e.target;
    setNote('');
    try {
      await api('student/profile-requests', { type, value: new FormData(form).get('value') });
      form.reset();
      setNote('sent');
      load();
    } catch (err) { fail(err); }
  }

  return (
    <section className="change">
      <h2>{t.askChange}</h2>
      {note && <p role="status">{t[note]}</p>}
      <form onSubmit={(e) => ask(e, 'address')}>
        <label>{t.newAddress}<input name="value" required maxLength="200" /></label>
        <button className="main">{t.send}</button>
      </form>
      <form onSubmit={(e) => ask(e, 'university')}>
        <label>{t.newUni}
          <select name="value" required defaultValue="">
            <option value="" disabled>{t.choose}</option>
            {data?.universities.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
          </select>
        </label>
        <button className="main">{t.send}</button>
      </form>
      <ul className="list">
        {data?.items.map((r) => (
          <li key={r._id}><b>{r.newAddress || r.newUniversityId?.name}</b><span>{t[`req_${r.status}`]}{r.reason && `: ${r.reason}`}</span></li>
        ))}
      </ul>
    </section>
  );
}
