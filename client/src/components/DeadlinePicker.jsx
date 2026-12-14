import { useState } from 'react';

const PRESETS = [
  { label: 'None', hours: 0 },
  { label: '+24h', hours: 24 },
  { label: '+48h', hours: 48 },
  { label: '+72h', hours: 72 },
  { label: '+1 week', hours: 168 },
];

function toDateAndTime(isoValue) {
  if (!isoValue) return { date: '', time: '23:59' };
  const d = new Date(isoValue);
  if (Number.isNaN(d.getTime())) return { date: '', time: '23:59' };
  const pad = (n) => String(n).padStart(2, '0');
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

function formatPreview(isoValue) {
  if (!isoValue) return 'No deadline set';
  const d = new Date(isoValue);
  if (Number.isNaN(d.getTime())) return 'No deadline set';
  return `Ends ${d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })} at ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

export default function DeadlinePicker({ value, onChange }) {
  const [showCustom, setShowCustom] = useState(false);
  const { date, time } = toDateAndTime(value);

  function applyPreset(hours) {
    if (hours === 0) {
      onChange('');
      setShowCustom(false);
      return;
    }
    const target = new Date(Date.now() + hours * 60 * 60 * 1000);
    onChange(target.toISOString());
  }

  function handleCustomChange(nextDate, nextTime) {
    if (!nextDate) {
      onChange('');
      return;
    }
    const safeTime = nextTime || '23:59';
    const parsed = new Date(`${nextDate}T${safeTime}`);
    if (!Number.isNaN(parsed.getTime())) {
      onChange(parsed.toISOString());
    }
  }

  return (
    <div className="deadline-picker">
      <div className="deadline-picker__presets">
        {PRESETS.map((p) => {
          const isNone = p.hours === 0 && !value;
          return (
            <button
              key={p.label}
              type="button"
              className={`deadline-preset ${isNone ? 'is-active' : ''}`}
              onClick={() => applyPreset(p.hours)}
            >
              {p.label}
            </button>
          );
        })}
        <button
          type="button"
          className={`deadline-preset ${showCustom ? 'is-active' : ''}`}
          onClick={() => setShowCustom((prev) => !prev)}
        >
          Custom
        </button>
      </div>

      {showCustom && (
        <div className="deadline-picker__custom">
          <input
            type="date"
            className="input"
            value={date}
            onChange={(e) => handleCustomChange(e.target.value, time)}
            aria-label="Deadline date"
          />
          <input
            type="time"
            className="input"
            value={time}
            onChange={(e) => handleCustomChange(date || toDateAndTime(new Date().toISOString()).date, e.target.value)}
            aria-label="Deadline time"
          />
        </div>
      )}

      <div className="deadline-picker__preview">{formatPreview(value)}</div>
    </div>
  );
}
