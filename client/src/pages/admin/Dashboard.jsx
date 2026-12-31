// Admin app shell: route-line menu on the side; the address after # decides the page
import { useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { ChatText, ClockCounterClockwise, ListChecks, GraduationCap, House, Money, Path, Plus, SignOut, SteeringWheel, Student, Van, X } from '@phosphor-icons/react';
import Overview from './Overview.jsx';
import Universities from './Universities.jsx';
import Vehicles from './Vehicles.jsx';
import Drivers from './Drivers.jsx';
import Students from './Students.jsx';
import Fees from './Fees.jsx';
import Trips from './Trips.jsx';
import Messages from './Messages.jsx';
import Requests from './Requests.jsx';
import AuditLog from './AuditLog.jsx';
import './app.css';
import { words } from './words.js';

const sections = [
  ['', 'overview', House, Overview],
  ['universities', 'unis', GraduationCap, Universities],
  ['vehicles', 'vehicles', Van, Vehicles],
  ['drivers', 'drivers', SteeringWheel, Drivers],
  ['students', 'students', Student, Students],
  ['trips', 'trips', Path, Trips],
  ['fees', 'fees', Money, Fees],
  ['requests', 'requests', ClockCounterClockwise, Requests],
  ['messages', 'messages', ChatText, Messages],
  ['audit', 'audit', ListChecks, AuditLog],
];

export default function Dashboard({ t: base, user, onLogout, onExpired }) {
  const t = { ...base, ...words[document.documentElement.lang === 'ur' ? 'ur' : 'en'] };
  const [page, setPage] = useState(location.hash.slice(1));

  // Keeps the browser's back button and page refresh working
  useEffect(() => {
    const change = () => setPage(location.hash.slice(1));
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, []);

  // The add form is a side drawer; it closes when the page changes
  const [adding, setAdding] = useState(false);
  useEffect(() => setAdding(false), [page]);

  // Hides the rows that do not match what is typed
  const search = (e) => document.querySelectorAll('.page .list li').forEach((li) => {
    li.hidden = !li.textContent.toLowerCase().includes(e.target.value.toLowerCase());
  });

  const [path, , , Page] = sections.find(([p]) => p === page) ?? sections[0];

  return (
    <MotionConfig reducedMotion="user">
      <div className={`shell ${adding ? 'adding' : ''}`}>
        <nav className="side">
          {sections.map(([p, label, Icon]) => (
            <a key={label} href={`#${p}`} aria-current={p === path ? 'page' : undefined}>
              {/* A highlight slides to the open page */}
              {p === path && <motion.i layoutId="pill" transition={{ duration: 0.22 }} />}
              <Icon weight="duotone" />
              <b>{t[label]}</b>
            </a>
          ))}
          <button onClick={onLogout}><SignOut /> <b>{t.logout}</b></button>
        </nav>
        <motion.div key={path} className="page" data-page={path} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
          {path && (
            <div className="tools">
              <input type="search" placeholder={t.search} aria-label={t.search} onInput={search} />
              {!['messages', 'requests', 'audit'].includes(path) && <button className="main" onClick={() => setAdding(true)}><Plus weight="bold" /> {t.addNew}</button>}
            </div>
          )}
          <Page t={t} user={user} onExpired={onExpired} />
        </motion.div>
        {adding && (
          <>
            <button className="shade" aria-label={t.close} onClick={() => setAdding(false)} />
            <button className="shut" onClick={() => setAdding(false)}><X weight="bold" /> {t.close}</button>
          </>
        )}
      </div>
    </MotionConfig>
  );
}
