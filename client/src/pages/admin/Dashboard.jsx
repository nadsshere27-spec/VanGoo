// Admin home: one coloured band per section; the address after # decides which page is open
import { useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { ArrowRight, GraduationCap, Money, SignOut, SteeringWheel, Student, Van } from '@phosphor-icons/react';
import { api } from '../../api.js';
import Universities from './Universities.jsx';
import Vehicles from './Vehicles.jsx';
import Drivers from './Drivers.jsx';
import Students from './Students.jsx';
import Fees from './Fees.jsx';

// "ready" marks the pages that are built; the others are shown but cannot be opened yet
const sections = [
  { key: 'unis', path: 'universities', Icon: GraduationCap, color: '#F4B72B', ready: true },
  { key: 'vehicles', path: 'vehicles', Icon: Van, color: '#87D9B5', ready: true },
  { key: 'drivers', path: 'drivers', Icon: SteeringWheel, color: '#FFC2D4', ready: true },
  { key: 'students', path: 'students', Icon: Student, color: '#E94A82', ready: true },
  { key: 'fees', path: 'fees', Icon: Money, color: '#87D9B5', ready: true },
];

export default function Dashboard({ t, user, onLogout, onExpired }) {
  const [page, setPage] = useState(location.hash.slice(1));
  const [counts, setCounts] = useState({});

  // Keeps the browser's back button and page refresh working
  useEffect(() => {
    const change = () => setPage(location.hash.slice(1));
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, []);

  // Fetches the totals each time the home page is opened; a failed one stays blank
  useEffect(() => {
    if (page) return;
    sections.forEach(({ path }) =>
      api(`admin/${path}`)
        .then((d) => setCounts((c) => ({ ...c, [path]: d.items.length })))
        .catch((err) => err.status === 401 && onExpired()));
  }, [page]);

  if (page === 'universities') return (
    <>
      <a className="back" href="#">{t.back}</a>
      <Universities t={t} onExpired={onExpired} />
    </>
  );

  if (page === 'vehicles') return (
    <>
      <a className="back" href="#">{t.back}</a>
      <Vehicles t={t} onExpired={onExpired} />
    </>
  );

  if (page === 'drivers') return (
    <>
      <a className="back" href="#">{t.back}</a>
      <Drivers t={t} onExpired={onExpired} />
    </>
  );

  if (page === 'students') return (
    <>
      <a className="back" href="#">{t.back}</a>
      <Students t={t} onExpired={onExpired} />
    </>
  );

  if (page === 'fees') return (
    <>
      <a className="back" href="#">{t.back}</a>
      <Fees t={t} onExpired={onExpired} />
    </>
  );

  return (
    <MotionConfig reducedMotion="user">
      <nav className="home">
        <h1>{t.welcome}, {user.name}</h1>
        {sections.map(({ key, path, Icon, color, ready }, i) => (
          <motion.a key={path} className="band" style={{ background: color }} href={ready ? `#${path}` : undefined}
            aria-disabled={!ready} initial={{ opacity: 0, x: -40 }} animate={{ opacity: ready ? 1 : 0.6, x: 0 }}
            transition={{ delay: i * 0.08 }} whileHover={ready ? { x: 10 } : undefined} whileTap={ready ? { scale: 0.98 } : undefined}>
            <Icon weight="duotone" />
            <b>{t[key]}</b>
            <span>{counts[path]}{!ready && ` · ${t.soon}`}</span>
            {ready && <ArrowRight className="go" />}
          </motion.a>
        ))}
        <button className="link" onClick={onLogout}><SignOut /> {t.logout}</button>
      </nav>
    </MotionConfig>
  );
}
