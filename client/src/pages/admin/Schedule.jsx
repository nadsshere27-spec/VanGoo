// One student's week: a time for each day, to university and back
import { useState } from 'react';
import { saveSchedule } from '../../api/trips.js';

const DAYS = [1, 2, 3, 4, 5, 6, 0];
const FIELDS = [['morningTripId', 'to_university'], ['returnTripId', 'from_university']];

export default function Schedule({ t, studentId, trips, drivers, week, onDone, onExpired }) {
  const [days, setDays] = useState(() => Object.fromEntries(DAYS.map((day) => [day, week?.days.find((d) => d.day === day) ?? {}])));
  const [status, setStatus] = useState('');
  const driver = (id) => drivers.find((d) => d.userId?._id === id)?.userId.name;

  const pick = (day, field, value) => { setStatus(''); setDays({ ...days, [day]: { ...days[day], [field]: value } }); };

  function copyMonday() {
    setStatus('');
    setDays({ ...days, 2: days[1], 3: days[1], 4: days[1], 5: days[1] });
  }

  async function save() {
    const list = DAYS.map((day) => ({ day, morningTripId: days[day].morningTripId, returnTripId: days[day].returnTripId }))
      .filter((d) => d.morningTripId || d.returnTripId);
    try {
      await saveSchedule(studentId, list);
      setStatus('saved');
      onDone();
    } catch (err) {
      if (err.status === 401) return onExpired();
      setStatus(err.message === 'Trip is full' ? 'tripFull' : err.status === 400 ? 'checkDetails' : 'fail');
    }
  }

  return (
    <div className="week-edit">
      {DAYS.map((day) => (
        <fieldset key={day}>
          <legend>{t.weekdays[day]}</legend>
          {FIELDS.map(([field, direction]) => (
            <label key={field}>{t[direction]}
              <select value={days[day][field] ?? ''} onChange={(e) => pick(day, field, e.target.value)}>
                <option value="">{t.noRide}</option>
                {trips.filter((x) => x.isActive && x.direction === direction && x.operatingDays.includes(day))
                  .map((x) => <option key={x._id} value={x._id}>{x.departureTime} · {driver(x.driverId)}</option>)}
              </select>
            </label>
          ))}
        </fieldset>
      ))}
      <button className="link" onClick={copyMonday}>{t.copyMonday}</button>
      <button className="main" onClick={save}>{t.saveSchedule}</button>
      {status && <p role="status">{t[status]}</p>}
    </div>
  );
}
