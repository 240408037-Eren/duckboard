const AVATAR_STYLES = {
  shades: { label: 'Shades Duck', symbol: '🕶️', bg: '#fef3c7' },
  cap: { label: 'Cap Duck', symbol: '🧢', bg: '#e0f2fe' },
  beanie: { label: 'Beanie Duck', symbol: '🧶', bg: '#fce7f3' },
  coffee: { label: 'Coffee Duck', symbol: '☕', bg: '#ede9fe' },
};

export default function DuckAvatar({ avatar = 'shades', name = '' }) {
  const variant = AVATAR_STYLES[avatar] || AVATAR_STYLES.shades;
  const title = name ? `${name} (${variant.label})` : variant.label;

  return (
    <span
      className="duck-avatar"
      style={{ backgroundColor: variant.bg }}
      title={title}
      aria-label={title}
    >
      <span aria-hidden="true">{variant.symbol}</span>
      {name && <span className="duck-avatar__name">{name}</span>}
    </span>
  );
}
