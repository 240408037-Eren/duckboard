import { useEffect, useState } from 'react';

const PRESETS = [
  { id: 'none', label: 'None', hours: 0 },
  { id: '24h', label: '+24h', hours: 24 },
  { id: '48h', label: '+48h', hours: 48 },
  { id: '72h', label: '+72h', hours: 72 },
  { id: '168h', label: '+1 week', hours: 168 },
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
  return `Ends ${d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} at ${d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
}

export default function DeadlinePicker({ value, onChange }) {
  const [mode, setMode] = useState(value ? 'custom' : 'none');
  const { date, time } = toDateAndTime(value);

  useEffect(() => {
    if (!value && mode !== 'custom') {
      setMode('none');
    } else if (value && mode === 'none') {
      setMode('custom');
    }
  }, [value, mode]);

  function applyPreset(preset) {
    setMode(preset.id);
    if (preset.hours === 0) {
      onChange('');
      return;
    }
    const target = new Date(Date.now() + preset.hours * 60 * 60 * 1000);
    onChange(target.toISOString());
  }

  function handleCustomChange(nextDate, nextTime) {
    setMode('custom');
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
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`deadline-preset ${mode === p.id ? 'is-active' : ''}`}
            onClick={() => applyPreset(p)}
          >
            {p.label}
          </button>
        ))}
        <button
          type="button"
          className={`deadline-preset ${mode === 'custom' ? 'is-active' : ''}`}
          onClick={() => setMode((prev) => (prev === 'custom' ? (value ? 'custom' : 'none') : 'custom'))}
        >
          Custom
        </button>
      </div>

      {mode === 'custom' && (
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
