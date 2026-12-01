export default function StatusBanner({ type = 'info', message, details = [] }) {
  if (!message) return null;

  return (
    <div className={`status-banner status-banner--${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <p className="status-banner__message">{message}</p>
      {details.length > 0 && (
        <ul className="status-banner__details">
          {details.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
