// Login and first password change
import { useState } from 'react';
import { GraduationCap, SteeringWheel, ShieldCheck, LockKey } from '@phosphor-icons/react';
import LoginScene from './LoginScene.jsx';
import { api } from './api.js';
import './auth.css';

const badges = { student: GraduationCap, driver: SteeringWheel, admin: ShieldCheck };

function AuthForm({ Badge, title, fields, button, t, send, errorFor, children }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await send(Object.fromEntries(new FormData(e.target)));
    } catch (err) {
      setError(err.status === 429 ? 'many' : errorFor[err.status] ?? 'fail');
      setBusy(false);
    }
  }

  return (
    <div className="auth">
    <LoginScene t={t} />
    <form onSubmit={submit}>
      <span className="badge"><Badge weight="duotone" aria-hidden="true" /></span>
      <h2>{title}</h2>
      {fields.map(([name, label, auto]) => (
        <label key={name}>{label}
          <input name={name} required dir="ltr" autoComplete={auto} autoCapitalize="none"
            type={name === 'username' || show ? 'text' : 'password'}
            minLength={name === 'newPassword' ? 8 : undefined} />
        </label>
      ))}
      <label className="check"><input type="checkbox" onChange={(e) => setShow(e.target.checked)} />{t.show}</label>
      {error && <p className="error" role="alert">{t[error]}</p>}
      <button className="main" disabled={busy}>{busy ? t.wait : button}</button>
      {children}
    </form>
    </div>
  );
}

export const Login = ({ t, role, onUser, onBack }) => (
  <AuthForm t={t} Badge={badges[role]} title={`${t[role]}: ${t.login}`} button={t.login} errorFor={{ 400: 'bad', 401: 'bad' }}
    fields={[['username', t.username, 'username'], ['password', t.password, 'current-password']]}
    send={async (data) => onUser((await api('auth/login', data)).user)}>
    <p>{t.forgot}</p>
    <button type="button" className="link" onClick={onBack}>{t.back}</button>
  </AuthForm>
);

export const ChangePassword = ({ t, onUser, onLogout }) => (
  <AuthForm t={t} Badge={LockKey} title={t.newPassword} button={t.save} errorFor={{ 400: 'badChange' }}
    fields={[['currentPassword', t.current, 'current-password'], ['newPassword', t.next, 'new-password']]}
    send={async (data) => onUser((await api('auth/change-password', data)).user)}>
    <button type="button" className="link" onClick={onLogout}>{t.logout}</button>
  </AuthForm>
);
