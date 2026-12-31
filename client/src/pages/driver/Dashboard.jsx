// Driver Dashboard
import { useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';

import {
  ArrowRight,
  Bus,
  CalendarDots,
  ChatCircleDots,
  Clock,
  MapPin,
  Phone,
  SignOut,
  UserCircle,
  WarningCircle,
  House,
} from '@phosphor-icons/react';

import { api } from '../../api.js';
import './driver.css';

const PAGES = [
  ['', 'home', House],
  ['trips', 'myTrips', Bus],
  ['messages', 'messages', ChatCircleDots],
  ['profile', 'profile', UserCircle],
];

const STATUS = [
  'pending',
  'picked_up',
  'student_absent',
  'unable_to_contact',
  'issue_reported',
  'dropped_off',
];

const rise = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
};

function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export default function Driver({ t, user, onLogout, onExpired }) {
  const [page, setPage] = useState(
    PAGES.some(([path]) => path === location.hash.slice(1))
      ? location.hash.slice(1)
      : ''
  );

  const [data, setData] = useState(null);
  const [profile, setProfile] = useState(null);
  const [messages, setMessages] = useState([]);
  const [unread, setUnread] = useState(0);
  const [selected, setSelected] = useState(null);
  const [thread, setThread] = useState([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [photo, setPhoto] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [issueFor, setIssueFor] = useState(null);
  const [issueNote, setIssueNote] = useState('');

  const fail = (err) => {
    if (err.status === 401) {
      return onExpired();
    }

    setError(err.status === 403 ? 'driverPermission' : 'fail');
  };

  async function loadDashboard() {
    try {
      const result = await api('driver/dashboard');
      setData(result);
    } catch (err) {
      fail(err);
    }
  }

  async function loadMessages() {
    try {
      const result = await api('driver/messages');
      setMessages(result.items);
      setUnread(result.unread);
    } catch (err) {
      fail(err);
    }
  }

  async function loadProfile() {
    try {
      const result = await api('driver/profile');
      setProfile(result);

      const response = await fetch('/api/driver/photo');

      if (response.ok) {
        setPhoto(URL.createObjectURL(await response.blob()));
      }
    } catch (err) {
      if (err.status !== 404) {
        fail(err);
      }
    }
  }

  useEffect(() => {
    loadDashboard();
    loadMessages();
    loadProfile();

    const change = () => {
      const hash = location.hash.slice(1);

      setPage(
        PAGES.some(([path]) => path === hash) ? hash : ''
      );
    };

    const online = () => {
      setIsOnline(true);
      loadDashboard();
      loadMessages();
    };

    const offline = () => {
      setIsOnline(false);
    };

    addEventListener('hashchange', change);
    addEventListener('online', online);
    addEventListener('offline', offline);

    return () => {
      removeEventListener('hashchange', change);
      removeEventListener('online', online);
      removeEventListener('offline', offline);
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      if (navigator.onLine) {
        loadMessages();
      }
    }, 30000);

    return () => clearInterval(timer);
  }, []);

  const trips = data?.items ?? [];

  const todayTrips = trips.filter(
    (trip) => trip.date === data?.today
  );

  const tomorrowTrips = trips.filter(
    (trip) => trip.date !== data?.today
  );

  const nextTrip =
    todayTrips.find((trip) =>
      trip.students.some(
        (student) => student.status === 'pending'
      )
    ) ??
    todayTrips[0] ??
    tomorrowTrips[0];

  const staleMinutes = data?.syncedAt
    ? (Date.now() - new Date(data.syncedAt).getTime()) / 60000
    : 0;

  const stale = staleMinutes > 30;
  const veryStale = staleMinutes > 360;

  async function markStatus(trip, student, status, note = '') {
    setBusy(true);
    setError('');

    try {
      await api(
        `driver/pickups/${trip.id}/${student.studentId}`,
        { status, note },
        'PATCH'
      );

      await loadDashboard();

      setIssueFor(null);
      setIssueNote('');
    } catch (err) {
      fail(err);
    }

    setBusy(false);
  }

  async function openThread(studentId, name) {
    setSelected({ studentId, name });
    setPage('messages');
    location.hash = 'messages';

    try {
      const result = await api(
        `driver/messages/${studentId}`
      );

      setThread(result.items);
      await loadMessages();
    } catch (err) {
      fail(err);
    }
  }

  async function sendMessage(e) {
    e.preventDefault();

    if (!selected || !draft.trim()) {
      return;
    }

    setBusy(true);

    try {
      const result = await api(
        `driver/messages/${selected.studentId}`,
        { text: draft.trim() }
      );

      setThread((old) => [...old, result.item]);
      setDraft('');

      await loadMessages();
    } catch (err) {
      fail(err);
    }

    setBusy(false);
  }

  async function uploadPhoto(file) {
    if (!file) {
      return;
    }

    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      file.size > 1024 * 1024
    ) {
      setError('photoRule');
      return;
    }

    setPhotoBusy(true);

    const reader = new FileReader();

    reader.onload = async () => {
      try {
        await api(
          'driver/photo',
          {
            contentType: file.type,
            data: reader.result,
          },
          'PUT'
        );

        if (photo) {
          URL.revokeObjectURL(photo);
        }

        setPhoto(URL.createObjectURL(file));
        setError('');
      } catch (err) {
        fail(err);
      }

      setPhotoBusy(false);
    };

    reader.onerror = () => {
      setError('photoRule');
      setPhotoBusy(false);
    };

    reader.readAsDataURL(file);
  }

  const initialsText = initials(user.name);

  const title =
    PAGES.find(([path]) => path === page)?.[1] ?? 'home';

  return (
    <MotionConfig reducedMotion="user">
      <div className="driver-app">

        <aside className="driver-rail">
          <div className="driver-hello">
            <span className="driver-avatar">
              {photo ? (
                <img src={photo} alt="" />
              ) : (
                initialsText
              )}
            </span>

            <div>
              <small>{t.welcome}</small>
              <h1>{user.name}</h1>
              <span className="driver-role">
                {t.driverRole}
              </span>
            </div>
          </div>

          <nav aria-label={t.driverNavigation}>
            {PAGES.map(([path, label, Icon]) => (
              <a
                key={label}
                href={`#${path}`}
                aria-current={
                  title === label ? 'page' : undefined
                }
              >
                {title === label && (
                  <motion.i
                    layoutId="driver-page"
                    transition={{ duration: 0.22 }}
                  />
                )}

                <Icon weight="duotone" />

                <b>{t[label]}</b>

                {label === 'messages' && unread > 0 && (
                  <span
                    className="message-dot"
                    aria-label={`${unread} ${t.unread}`}
                  />
                )}
              </a>
            ))}

            <button onClick={onLogout}>
              <SignOut weight="duotone" />
              <b>{t.logout}</b>
            </button>
          </nav>
        </aside>

        <motion.main
          className="driver-view"
          key={page}
          {...rise}
        >
          <div className="driver-meta-line">
            <span>
              {t.today}: <bdi>{data?.today ?? t.loading}</bdi>
            </span>

            <span
              className={`driver-connection ${
                isOnline ? 'online' : 'offline'
              }`}
            >
              <i />
              {isOnline
                ? t.connectionOnline
                : t.connectionOffline}
            </span>
          </div>

          {!isOnline && (
            <p className="driver-sync-warning" role="status">
              {t.offlineNoUpdates}
            </p>
          )}

          {isOnline && stale && (
            <p className="driver-sync-warning" role="status">
              {veryStale
                ? t.veryStaleNotice
                : t.staleNotice}
            </p>
          )}

          {error && (
            <p className="driver-error" role="alert">
              <WarningCircle />
              {t[error] ?? t.fail}
            </p>
          )}

          {page === '' && (
            <>
              {nextTrip ? (
                <section className="driver-next">
                  <div className="driver-next-top">
                    <span>{t.nextTrip}</span>
                    <span>
                      {nextTrip.date === data?.today
                        ? t.today
                        : t.tomorrow}
                    </span>
                  </div>

                  <strong>{nextTrip.departureTime}</strong>

                  <div className="driver-route-line">
                    <i />
                  </div>

                  <div className="driver-route-labels">
                    <b>
                      {nextTrip.direction === 'to_university'
                        ? t.sheikhupura
                        : t.lahore}
                    </b>

                    <b>
                      {nextTrip.direction === 'to_university'
                        ? t.lahore
                        : t.sheikhupura}
                    </b>
                  </div>

                  <p>
                    <Bus weight="duotone" />
                    {nextTrip.vehicle}
                    <span>·</span>
                    {nextTrip.students.length} {t.studentCount}
                  </p>
                </section>
              ) : (
                <section className="driver-empty">
                  <CalendarDots />
                  <h2>{t.noTripsToday}</h2>
                  <p>{t.noTripsHint}</p>
                </section>
              )}

              <TripSection
                title={t.todayTrips}
                trips={todayTrips}
                t={t}
                onMark={markStatus}
                onMessage={openThread}
                busy={busy}
                isOnline={isOnline}
                today={data?.today}
                issueFor={issueFor}
                setIssueFor={setIssueFor}
                issueNote={issueNote}
                setIssueNote={setIssueNote}
              />

              <TripSection
                title={t.tomorrowTrips}
                trips={tomorrowTrips}
                t={t}
                onMark={markStatus}
                onMessage={openThread}
                busy={busy}
                isOnline={isOnline}
                today={data?.today}
                issueFor={issueFor}
                setIssueFor={setIssueFor}
                issueNote={issueNote}
                setIssueNote={setIssueNote}
              />

              <p className="driver-sync">
                <Clock />
                {t.lastSynced}:
                <bdi>
                  {data?.syncedAt
                    ? new Date(data.syncedAt).toLocaleTimeString(
                        [],
                        {
                          hour: '2-digit',
                          minute: '2-digit',
                        }
                      )
                    : t.loading}
                </bdi>
              </p>
            </>
          )}

          {page === 'trips' && (
            <>
              <header className="driver-page-heading">
                <div>
                  <small>{t.driverWorkspace}</small>
                  <h2>{t.myTrips}</h2>
                </div>

                <button
                  className="driver-refresh"
                  onClick={loadDashboard}
                >
                  {t.refresh}
                </button>
              </header>

              <TripSection
                title={t.todayTrips}
                trips={todayTrips}
                t={t}
                onMark={markStatus}
                onMessage={openThread}
                busy={busy}
                isOnline={isOnline}
                today={data?.today}
                issueFor={issueFor}
                setIssueFor={setIssueFor}
                issueNote={issueNote}
                setIssueNote={setIssueNote}
              />

              <TripSection
                title={t.tomorrowTrips}
                trips={tomorrowTrips}
                t={t}
                onMark={markStatus}
                onMessage={openThread}
                busy={busy}
                isOnline={isOnline}
                today={data?.today}
                issueFor={issueFor}
                setIssueFor={setIssueFor}
                issueNote={issueNote}
                setIssueNote={setIssueNote}
              />

              {trips.length === 0 && (
                <p>{t.noTripsHint}</p>
              )}
            </>
          )}

          {page === 'messages' && (
            <section className="driver-messages">
              <header className="driver-page-heading">
                <div>
                  <small>{t.driverWorkspace}</small>
                  <h2>{t.messages}</h2>
                </div>
              </header>

              <div className="driver-chat-layout">
                <div className="driver-chat-list">
                  {messages.length === 0 && (
                    <p>{t.noDriverMessages}</p>
                  )}

                  {messages.map((item) => (
                    <button
                      key={item.id}
                      className={
                        selected?.studentId === item.studentId
                          ? 'chosen'
                          : ''
                      }
                      onClick={() =>
                        openThread(item.studentId, item.name)
                      }
                    >
                      <span className="mini-avatar">
                        {initials(item.name)}
                      </span>

                      <span>
                        <b>{item.name}</b>
                        <small>
                          {item.lastMessage || t.startConversation}
                        </small>
                      </span>

                      {item.unread > 0 && (
                        <i>{item.unread}</i>
                      )}
                    </button>
                  ))}
                </div>

                <div className="driver-thread">
                  {selected ? (
                    <>
                      <h3>{selected.name}</h3>

                      <div className="driver-bubbles">
                        {thread.map((item) => (
                          <p
                            key={item._id}
                            className={
                              String(item.senderId) === user.id ||
                              String(item.senderId) === user._id
                                ? 'mine'
                                : ''
                            }
                          >
                            {item.text}
                          </p>
                        ))}

                        {thread.length === 0 && (
                          <p className="thread-empty">
                            {t.startConversation}
                          </p>
                        )}
                      </div>

                      <form onSubmit={sendMessage}>
                        <input
                          value={draft}
                          onChange={(e) =>
                            setDraft(e.target.value)
                          }
                          maxLength="500"
                          placeholder={t.writeMessage}
                          aria-label={t.writeMessage}
                        />

                        <button
                          className="driver-action"
                          disabled={busy || !draft.trim()}
                        >
                          {t.send}
                        </button>
                      </form>
                    </>
                  ) : (
                    <p className="thread-empty">
                      {t.chooseConversation}
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}

          {page === 'profile' && (
            <section className="driver-profile">
              <header className="driver-page-heading">
                <div>
                  <small>{t.driverWorkspace}</small>
                  <h2>{t.profile}</h2>
                </div>
              </header>

              <div className="profile-photo-row">
                <span className="profile-photo">
                  {photo ? (
                    <img src={photo} alt={t.profilePhoto} />
                  ) : (
                    initialsText
                  )}
                </span>

                <div>
                  <b>{user.name}</b>
                  <p>{t.profilePhotoHint}</p>

                  <label className="photo-pick">
                    {photoBusy ? t.wait : t.changePhoto}

                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={photoBusy}
                      onChange={(e) =>
                        uploadPhoto(e.target.files?.[0])
                      }
                    />
                  </label>
                </div>
              </div>

              <dl className="driver-facts">
                <div>
                  <dt>{t.fullName}</dt>
                  <dd>
                    {profile?.user?.name ?? user.name}
                  </dd>
                </div>

                <div>
                  <dt>{t.username}</dt>
                  <dd>
                    <bdi>
                      {profile?.user?.username ?? user.username}
                    </bdi>
                  </dd>
                </div>

                <div>
                  <dt>{t.phone}</dt>
                  <dd>
                    <bdi>
                      {profile?.details?.contactNumber || t.notAdded}
                    </bdi>
                  </dd>
                </div>

                <div>
                  <dt>{t.accountStatus}</dt>
                  <dd>{t.active}</dd>
                </div>
              </dl>

              <p className="driver-note">
                {t.profileContactAdmin}
              </p>
            </section>
          )}
        </motion.main>
      </div>
    </MotionConfig>
  );
}

function TripSection({
  title,
  trips,
  t,
  onMark,
  onMessage,
  busy,
  isOnline,
  today,
  issueFor,
  setIssueFor,
  issueNote,
  setIssueNote,
}) {
  return (
    <section className="driver-trip-section">
      <h2>
        {title}

        {trips[0] ? (
          <small className="trip-date">
            {' · '}
            <bdi>{trips[0].date}</bdi>
          </small>
        ) : null}
      </h2>

      {trips.length === 0 && (
        <p className="driver-muted">
          {t.noTripsInSection}
        </p>
      )}

      {trips.map((trip) => (
        <article className="driver-trip" key={trip.id}>
          <div className="trip-heading">
            <div>
              <strong>{trip.departureTime}</strong>

              <span>
                {trip.direction === 'to_university'
                  ? t.toUniversity
                  : t.returnHome}
              </span>
            </div>

            <div className="trip-meta">
              <b>
                <Bus />
                {trip.vehicle}
              </b>

              <small>
                {trip.students.length} / {trip.capacity} {t.seats}
              </small>
            </div>
          </div>

          <div className="trip-destination">
            <MapPin />

            <span>
              {t.endAt}:{' '}
              <b>
                {trip.direction === 'to_university'
                  ? t.lahore
                  : t.sheikhupura}
              </b>
            </span>

            <span>
              {t.expectedEnd}:{' '}
              <bdi>{trip.endTime}</bdi>
            </span>
          </div>

          {trip.students.length === 0 && (
            <p className="driver-muted">
              {t.noStudentsAssigned}
            </p>
          )}

          <ol className="driver-stops">
            {trip.students.map((student) => (
              <li key={student.studentId}>
                <span className="stop-number">
                  {student.order}
                </span>

                <div className="stop-main">
                  <div className="stop-name">
                    <b>{student.name}</b>

                    <span
                      className={`status status-${student.status}`}
                    >
                      {t[student.status]}
                    </span>
                  </div>

                  <p>
                    <MapPin />
                    <b>{t.pickup}:</b>{' '}
                    {student.pickupAddress || t.notAdded}

                    {student.pickupArea
                      ? ` · ${student.pickupArea}`
                      : ''}

                    {student.pickupLandmark
                      ? ` · ${student.pickupLandmark}`
                      : ''}
                  </p>

                  <p>
                    <ArrowRight />
                    <b>{t.dropOff}:</b>{' '}
                    {student.dropAddress || t.notAdded}

                    {student.dropArea
                      ? ` · ${student.dropArea}`
                      : ''}

                    {student.dropLandmark
                      ? ` · ${student.dropLandmark}`
                      : ''}
                  </p>

                  {student.contactNumber && (
                    <a
                      className="student-phone"
                      href={`tel:${student.contactNumber}`}
                    >
                      <Phone />
                      <bdi>{student.contactNumber}</bdi>
                    </a>
                  )}

                  <div className="stop-actions">
                    <button
                      className="message-student"
                      onClick={() =>
                        onMessage(student.studentId, student.name)
                      }
                    >
                      <ChatCircleDots />
                      {t.message}
                    </button>

                    <select
                      aria-label={`${t.updateStatus}: ${student.name}`}
                      value={student.status}
                      disabled={
                        busy ||
                        !isOnline ||
                        trip.date !== today
                      }
                      onChange={(e) => {
                        if (e.target.value === 'issue_reported') {
                          setIssueFor(
                            `${trip.id}:${student.studentId}`
                          );
                          return;
                        }

                        onMark(
                          trip,
                          student,
                          e.target.value
                        );
                      }}
                    >
                      {STATUS.map((status) => (
                        <option key={status} value={status}>
                          {t[status]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <p className="stop-status-hint">
                    {t.statusRuleHint}
                  </p>

                  {issueFor ===
                    `${trip.id}:${student.studentId}` && (
                    <div className="issue-entry">
                      <input
                        value={issueNote}
                        onChange={(e) =>
                          setIssueNote(e.target.value)
                        }
                        maxLength="240"
                        placeholder={t.issueNote}
                      />

                      <button
                        disabled={busy || !issueNote.trim()}
                        onClick={() =>
                          onMark(
                            trip,
                            student,
                            'issue_reported',
                            issueNote
                          )
                        }
                      >
                        {t.save}
                      </button>

                      <button
                        onClick={() => {
                          setIssueFor(null);
                          setIssueNote('');
                        }}
                      >
                        {t.cancel}
                      </button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </article>
      ))}
    </section>
  );
}