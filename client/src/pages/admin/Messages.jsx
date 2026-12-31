// Admin screen: messages sent by students
import { ask } from '../../ui/ask.jsx';
import { useEffect, useState } from 'react';
import { api } from '../../api.js';

export default function Messages({ t, onExpired }) {
  const [items, setItems] = useState(null);
  const fail = (err) => (err.status === 401 ? onExpired() : setItems([]));
  const load = () => api('admin/messages').then((d) => setItems(d.items)).catch(fail);
  useEffect(() => { load(); }, []);

  return (
    <ul className="list">
      {items?.length === 0 && <p>{t.noMessages}</p>}
      {items?.map((m) => (
        <li key={m._id}>
          <b>{m.studentId?.name}</b> <span>{m.message}</span>
          <button className="link" onClick={async () => (await ask(`${t.done}?`)) && api(`admin/messages/${m._id}`, {}, 'PATCH').then(load).catch(fail)}>{t.done}</button>
        </li>
      ))}
    </ul>
  );
}
