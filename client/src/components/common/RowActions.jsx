// Edit, activate or deactivate, and delete buttons for one list row
import { createPortal } from 'react-dom';
import { ask } from '../../ui/ask.jsx';
import { useState } from 'react';
import { api } from '../../api.js';

// fields: [name, label, input settings]; an empty password field means "do not reset"
export default function RowActions({ t, path, title, fields, values, active, removable, onDone, onExpired }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function send(body, method, question) {
    if (question && !(await ask(`${title}: ${question}`))) return;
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
      <button className="link" onClick={() => setOpen(true)}>{t.edit}</button>
      <button className="link" disabled={busy}
        onClick={() => send({ isActive: !active }, 'PATCH', active ? t.askOff : t.askOn)}>
        {active ? t.turnOff : t.turnOn}
      </button>
      {removable && <button className="link" disabled={busy} onClick={() => send(null, 'DELETE', t.askDelete)}>{t.remove}</button>}
      {/* The edit form opens as a sheet inside the app */}
      {open && createPortal(
        <div className="edit-shade">
          <form onSubmit={save}>
            <h2>{title}</h2>
            {fields.map(([name, label, settings]) => (
              <label key={name}>{t[label]}<input name={name} defaultValue={values[name] ?? ''} {...settings} /></label>
            ))}
            {error && <p className="error" role="alert">{t[error]}</p>}
            <div className="two">
              <button type="button" onClick={() => setOpen(false)}>{t.cancel}</button>
              <button className="yes" disabled={busy}>{t.saveChanges}</button>
            </div>
          </form>
        </div>,
        document.body,
      )}
      {error && <p className="error" role="alert">{t[error]}</p>}
    </div>
  );
}
