// Student app: side menu (bottom bar on phones); the address after # picks the page
import { useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { ChatText, ChatsCircle, GraduationCap, House, IdentificationCard, MapPin, Money, PaperPlaneTilt, Phone, SignOut, User, Van, WarningCircle } from '@phosphor-icons/react';
import { api } from '../../api.js';
import { MyVan, NextRide, Week, useSchedule } from './MySchedule.jsx';

import Chat from './Chat.jsx';
import AddressRequest from './AddressRequest.jsx';
const PAGES = [['', 'home', House], ['van', 'mySlots', Van], ['fees', 'fees', Money], ['chat', 'chat', ChatsCircle], ['messages', 'messages', ChatText], ['profile', 'profile', User]];
const rise = { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 } };

export default function Profile({ t, user, onLogout, onExpired }) {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('');
  const [hash, setHash] = useState(location.hash.slice(1));
  const schedule = useSchedule(onExpired);
  const [unread, setUnread] = useState(0); // new driver messages, checked every 30 seconds
  useEffect(() => {
    const check = () => api('student/chat').then((d) => setUnread(d.items.reduce((n, c) => n + c.unread, 0))).catch(() => {});
    check();
    const timer = setInterval(check, 30000);
    return () => clearInterval(timer);
  }, [hash]);
  const fail = (err) => (err.status === 401 ? onExpired() : setStatus(err.status === 429 ? 'waitReply' : 'fail'));
  useEffect(() => { api('student/profile').then(setData).catch(fail); }, []);
  // Keeps the back button and page refresh working
  useEffect(() => {
    const change = () => setHash(location.hash.slice(1));
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, []);

  async function send(e) {
    e.preventDefault();
    const form = e.target;
    try {
      await api('student/messages', Object.fromEntries(new FormData(form)));
      form.reset();
      setStatus('sent');
    } catch (err) { fail(err); }
  }

  const [page] = PAGES.find(([p]) => p === hash) ?? PAGES[0];
  const d = data?.details;
  const late = data?.fees.filter((f) => f.status === 'overdue') ?? [];
  const latest = data?.fees[0];
  const initials = user.name.split(' ').map((w) => w[0]).slice(0, 2).join('');
  const facts = [[IdentificationCard, 'username', user.username], [Phone, 'phone', d?.contactNumber], [GraduationCap, 'university', d?.universityId?.name], [MapPin, 'area', d?.area], [House, 'homeAddress', d?.homeAddress]];

  return (
    <MotionConfig reducedMotion="user">
      <div className="me">
        <div className="sparkles" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 100}%`, animationDelay: `${(i % 6) * 0.5}s` }} />)}</div>

        <aside className="rail">
          <div className="hello">
            <span className="avatar">{initials}</span>
            <div><small>{t.welcome}</small><h1>{user.name}</h1></div>
          </div>
          <nav>
            {PAGES.map(([p, label, Icon]) => (
              <a key={label} href={`#${p}`} aria-current={p === page ? 'page' : undefined}>
                {/* The highlight slides to the open page */}
                {p === page && <motion.i layoutId="student-page" transition={{ duration: 0.25 }} />}
                <Icon weight="duotone" /><b>{t[label]}</b>{p === 'chat' && unread > 0 && <em className="dot">{unread}</em>}
              </a>
            ))}
            <button onClick={onLogout}><SignOut weight="duotone" /><b>{t.logout}</b></button>
          </nav>
        </aside>

        <motion.div key={page} className="view" {...rise}>
          {page === '' && <NextRide t={t} schedule={schedule} university={d?.universityId?.name} />}
          {late.length > 0 && <p className="late" role="alert"><WarningCircle weight="fill" /> {t.lateNotice} <bdi>{late.map((f) => f.dueDate).join(', ')}</bdi></p>}

          {page === '' && (
            <>
              <div className="columns">
                <Week t={t} schedule={schedule} />
                <motion.div {...rise} transition={{ delay: 0.25 }}>
                  <h2>{t.fees}</h2>
                  {latest ? (
                    <a href="#fees" className={`glance ${latest.status}`}>
                      <bdi>PKR {latest.amount}</bdi><b>{t[latest.status]}</b><small>{t.dueDate}: <bdi>{latest.dueDate}</bdi></small>
                    </a>
                  ) : <p>{data ? t.noFee : t.loading}</p>}
                  <a href="#messages" className="shortcut"><ChatText weight="duotone" /> {t.tellAdmin}</a>
                </motion.div>
              </div>
            </>
          )}

          {page === 'van' && <MyVan t={t} schedule={schedule} />}

          {page === 'fees' && (
            <section>
              <h2>{t.fees}</h2>
              {data?.fees.length === 0 && <p>{t.noFee}</p>}
              <ol className="timeline">
                {data?.fees.map((f, i) => (
                  <motion.li key={f._id} className={f.status} {...rise} transition={{ delay: i * 0.07 }}>
                    <bdi>{f.period}</bdi><b>PKR {f.amount}</b><em>{t[f.status]}</em><small>{t.dueDate}: <bdi>{f.dueDate}</bdi></small>
                  </motion.li>
                ))}
              </ol>
            </section>
          )}

          {page === 'messages' && (
            <form onSubmit={send}>
              <h2>{t.tellAdmin}</h2>
              <textarea name="message" required maxLength="500" rows="5" aria-label={t.tellAdmin} />
              <button className="main"><PaperPlaneTilt weight="bold" /> {t.send}</button>
              {status && <p role="status">{t[status]}</p>}
            </form>
          )}

          {page === 'chat' && <Chat t={t} onExpired={onExpired} />}
          {page === 'profile' && <AddressRequest t={t} onExpired={onExpired} />}
          {page === 'profile' && (
            <dl>
              {facts.map(([Icon, label, value], i) => (
                <motion.div key={label} {...rise} transition={{ delay: i * 0.07 }}>
                  <dt><Icon weight="duotone" /> {t[label]}</dt><dd><bdi>{value}</bdi></dd>
                </motion.div>
              ))}
            </dl>
          )}
        </motion.div>
      </div>
    </MotionConfig>
  );
}
