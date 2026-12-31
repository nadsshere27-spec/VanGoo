// Text chat with the driver of your van
import { useEffect, useRef, useState } from 'react';
import { PaperPlaneTilt } from '@phosphor-icons/react';
import { api } from '../../api.js';

export default function Chat({ t, onExpired }) {
  const [drivers, setDrivers] = useState(null);
  const [open, setOpen] = useState('');
  const [chat, setChat] = useState(null);
  const [failed, setFailed] = useState(false);
  const fail = (err) => (err.status === 401 ? onExpired() : setFailed(true));
  const driver = open || drivers?.[0]?.id;
  const name = drivers?.find((d) => d.id === driver)?.name;
  const list = useRef(null);
  // Jumps to the newest message, but not on every refresh
  useEffect(() => { list.current?.scrollTo(0, list.current.scrollHeight); }, [chat?.items.length]);
  const time = (date) => date && new Date(date).toLocaleTimeString('en-GB', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit' });

  useEffect(() => { api('student/chat').then((d) => setDrivers(d.items)).catch(fail); }, []);

  // Checks for new messages every 10 seconds while the chat is open
  const load = () => api(`student/chat/${driver}`).then((d) => { setChat(d); setFailed(false); }).catch(fail);
  useEffect(() => {
    if (!driver) return;
    setChat(null);
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [driver]);

  async function send(e) {
    e.preventDefault();
    const form = e.target;
    try {
      await api(`student/chat/${driver}`, Object.fromEntries(new FormData(form)));
      form.reset();
      load();
    } catch (err) { fail(err); }
  }

  return (
    <section className="chat">
      <h2>{t.chat}</h2>
      {failed && <p className="error" role="alert">{t.fail}</p>}
      {drivers?.length === 0 && <p>{t.noDriver}</p>}
      <div className="who">
        {drivers?.map((d) => (
          <button key={d.id} aria-pressed={d.id === driver} onClick={() => setOpen(d.id)}>
            {d.name}{d.unread > 0 && d.id !== driver && <b className="dot">{d.unread}</b>}
          </button>
        ))}
      </div>
      {driver && (
        <div className="chatbox">
          <header><i>{name?.[0]}</i><div><b>{name}</b><small>{t.chatSeen}</small></div></header>
          <div className="scroll" ref={list} aria-live="polite">
            {chat?.items.map((m) => (
              <p key={m._id} dir="auto" className={m.senderId === chat.me ? 'mine' : ''}>{m.text}<time>{time(m.createdAt)}</time></p>
            ))}
          </div>
          <form onSubmit={send}>
            <input name="text" maxLength="500" required autoComplete="off" aria-label={t.writeMessage} placeholder={t.writeMessage} />
            <button aria-label={t.send}><PaperPlaneTilt weight="bold" /></button>
          </form>
        </div>
      )}
    </section>
  );
}
