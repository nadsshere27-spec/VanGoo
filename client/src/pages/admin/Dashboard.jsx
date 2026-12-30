// Admin app shell: route-line menu on the side; the address after # decides the page
import { useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { GraduationCap, House, Money, SignOut, SteeringWheel, Student, Van } from '@phosphor-icons/react';
import Overview from './Overview.jsx';
import Universities from './Universities.jsx';
import Vehicles from './Vehicles.jsx';
import Drivers from './Drivers.jsx';
import Students from './Students.jsx';
import Fees from './Fees.jsx';
import './shell.css';

const sections = [
  ['', 'overview', House, Overview],
  ['universities', 'unis', GraduationCap, Universities],
  ['vehicles', 'vehicles', Van, Vehicles],
  ['drivers', 'drivers', SteeringWheel, Drivers],
  ['students', 'students', Student, Students],
  ['fees', 'fees', Money, Fees],
];

export default function Dashboard({ t, user, onLogout, onExpired }) {
  const [page, setPage] = useState(location.hash.slice(1));

  // Keeps the browser's back button and page refresh working
  useEffect(() => {
    const change = () => setPage(location.hash.slice(1));
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, []);

  const [path, , , Page] = sections.find(([p]) => p === page) ?? sections[0];

  return (
    <MotionConfig reducedMotion="user">
      <div className="shell">
        <nav className="side">
          {sections.map(([p, label, Icon]) => (
            <a key={label} href={`#${p}`} aria-current={p === path ? 'page' : undefined}>
              {/* The van drives along the route to the open page */}
              <span className="stop">
                {p === path && <motion.i layoutId="van" transition={{ type: 'spring', stiffness: 260, damping: 26 }}><Van weight="fill" /></motion.i>}
              </span>
              <Icon weight="duotone" />
              <b>{t[label]}</b>
            </a>
          ))}
          <button onClick={onLogout}><SignOut /> <b>{t.logout}</b></button>
        </nav>
        {/* A small van crosses the top of the screen on every page change */}
        <motion.span key={`go-${path}`} className="dash" aria-hidden="true" initial={{ x: '-10vw', opacity: 1 }}
          animate={{ x: '110vw', opacity: 0 }} transition={{ duration: 0.9, ease: 'easeIn' }}>
          <Van weight="fill" />
        </motion.span>
        <motion.div key={path} className="page" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
          <Page t={t} user={user} onExpired={onExpired} />
        </motion.div>
      </div>
    </MotionConfig>
  );
}
