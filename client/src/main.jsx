// App shell: language, horn setting and which screen is shown
import { ask } from './ui/ask.jsx';
import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { SpeakerHigh, SpeakerSlash, Sun, Moon } from '@phosphor-icons/react';
import Van from './Van.jsx';
import { Login, ChangePassword } from './Forms.jsx';
import { api } from './api.js';
import { text } from './text.js';
const Dashboard = lazy(() => import('./pages/admin/Dashboard.jsx')); // downloaded only for this role
const Profile = lazy(() => import('./pages/student/Profile.jsx')); // downloaded only for this role
const Driver = lazy(() => import('./pages/driver/Dashboard.jsx')); // downloaded only for this role
import Stars from './Stars.jsx';
// Page styles load here, before the dark theme, so the order never changes
import './pages/admin/shell.css';
import './pages/admin/trips.css';
import './pages/driver/driver.css';
import './pages/student/profile.css';
import { clearList } from './offline.js';
import './styles.css';
import './chatbox.css';
import './dark.css'; // must stay after styles.css so it can override it
import './welcome-phone.css';

// Saved choices are optional, so storage errors are ignored
const load = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* not saved */ } };

// A saved choice wins; on the first visit the device setting decides
const firstTheme = () => {
  const saved = load('theme');
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

function App() {
  const [theme, setTheme] = useState(firstTheme);
  const [lang, setLang] = useState(load('lang') === 'ur' ? 'ur' : 'en');
  const [muted, setMuted] = useState(load('muted') === 'yes');
  const [role, setRole] = useState(null);
  const [user, setUser] = useState(null);
  const t = text[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
    save('lang', lang);
  }, [lang]);
  // Set before the screen is drawn, so dark mode does not flash light first
  useLayoutEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => save('muted', muted ? 'yes' : 'no'), [muted]);
  // Keeps a logged-in person logged in after a page refresh
  useEffect(() => { api('auth/me').then((d) => setUser(d.user)).catch(() => {}); }, []);

  async function logout() {
    if (!(await ask(`${t.logout}?`))) return;
    try { await api('auth/logout', null, 'POST'); } catch (err) { if (err.status !== 401) return ask(t.fail); }
    clearList(); // no student details stay on a shared phone
    location.hash = ''; // the next login starts at the home page
    setUser(null);
    setRole(null);
  }

  // Saved only on a tap, so an untouched app keeps following the device
  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    save('theme', next);
  }

  function goHome() {
    location.hash = '';
    if (!user) setRole(null);
    scrollTo({ top: 0 });
  }

  let screen;
  if (user?.mustChangePassword) screen = <ChangePassword t={t} onUser={setUser} onLogout={logout} />;
  else if (user?.role === 'admin') screen = <Dashboard t={t} user={user} onLogout={logout} onExpired={() => setUser(null)} />;
  else if (user?.role === 'student') screen = <Profile t={t} user={user} onLogout={logout} onExpired={() => setUser(null)} />;
  else if (user?.role === 'driver') screen = <Driver t={t} user={user} onLogout={logout} onExpired={() => setUser(null)} />;
  else if (user) screen = (
    <section><h2>{t.hello}</h2><p>{user.name} ({t[user.role]})</p><button className="main" onClick={logout}>{t.logout}</button></section>
  );
  else if (role) screen = <Login t={t} role={role} onUser={setUser} onBack={() => setRole(null)} />;
  else screen = (
    <>
      <h1>{t.tagline.split(t.mark)[0]}<mark>{t.mark}</mark>{t.tagline.split(t.mark)[1]}</h1>
      <p>{t.tap}</p>
      <Van t={t} rtl={lang === 'ur'} muted={muted} onPick={setRole} />
    </>
  );

  return (
    <>
      {!user && <Stars />}
      {(user?.role === 'admin' || user?.role === 'driver') && (
        <div className="night-sparkles" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 100}%`, animationDelay: `${(i % 6) * 0.5}s` }} />)}
        </div>
      )}
      <header>
        {/* The logo goes to the home page */}
        <b dir="ltr" role="button" tabIndex="0" onClick={goHome} onKeyDown={(e) => e.key === 'Enter' && goHome()}>Van<i>G</i>oo</b>
        <div>
          <button className="pill" onClick={() => setMuted(!muted)} aria-label={muted ? t.unmute : t.mute}>
            {muted ? <SpeakerSlash /> : <SpeakerHigh />}
          </button>
          <button className="pill" onClick={toggleTheme} aria-label={theme === 'dark' ? t.light : t.dark}>
            {theme === 'dark' ? <Sun /> : <Moon />}
          </button>
          <button className="pill" onClick={() => setLang(lang === 'en' ? 'ur' : 'en')}>{t.other}</button>
        </div>
      </header>
      <main><Suspense fallback={<p>{t.loading}</p>}>{screen}</Suspense></main>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
