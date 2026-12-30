// Edit, activate or deactivate, and delete buttons for one list row
import { useState } from 'react';
import { api } from '../../api.js';

// fields: [name, label, input settings]; an empty password field means "do not reset"
export default function RowActions({ t, path, title, fields, values, active, removable, onDone, onExpired }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function send(body, method, question) {
    if (question && !confirm(`${title}: ${question}`)) return;
    setBusy(true);
    setError('');
    try {
      await api(path, body, method);
      setOpen(false);
      onDone();
    } catch (err) {
      if (err.status === 401) return onExpired();
      setError(err.status === 409 ? (method === 'DELETE' ? 'inUse' : 'duplicate') : err.status === 400 ? 'checkDetails' : 'fail');
    }
    setBusy(false);
  }

  function save(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    if (!data.password) delete data.password;
    send(data, 'PATCH', data.password ? t.askReset : t.askSave);
  }

  return (
    <div className="actions">
      <button className="link" onClick={() => setOpen(!open)}>{open ? t.cancel : t.edit}</button>
      <button className="link" disabled={busy}
        onClick={() => send({ isActive: !active }, 'PATCH', active ? t.askOff : t.askOn)}>
        {active ? t.turnOff : t.turnOn}
      </button>
      {removable && <button className="link" disabled={busy} onClick={() => send(null, 'DELETE', t.askDelete)}>{t.remove}</button>}
      {open && (
        <form onSubmit={save}>
          {fields.map(([name, label, settings]) => (
            <label key={name}>{t[label]}<input name={name} defaultValue={values[name] ?? ''} {...settings} /></label>
          ))}
          <button className="main" disabled={busy}>{t.saveChanges}</button>
        </form>
      )}
      {error && <p className="error" role="alert">{t[error]}</p>}
    </div>
  );
}
