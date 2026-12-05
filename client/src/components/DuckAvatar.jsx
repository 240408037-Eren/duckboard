export const DUCK_AVATAR_OPTIONS = [
  { id: 'shades', label: 'Cool Shades' },
  { id: 'cap', label: 'Jam Cap' },
  { id: 'beanie', label: 'Cozy Beanie' },
  { id: 'coffee', label: 'Coffee Duck' },
];

export default function DuckAvatar({
  variant,
  avatar,
  name = '',
  size = 40,
  label = 'Duck avatar',
}) {
  const chosen = variant || avatar || 'shades';
  const safeVariant = DUCK_AVATAR_OPTIONS.some((opt) => opt.id === chosen) ? chosen : 'shades';
  const ariaLabel = name ? `${name} (${safeVariant})` : label;

  const svg = (
    <svg
      width={name ? Math.min(size, 24) : size}
      height={name ? Math.min(size, 24) : size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={ariaLabel}
      className="duck-avatar"
    >
      <circle cx="32" cy="32" r="30" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2" />
      <circle cx="32" cy="34" r="18" fill="#fbbf24" />
      <ellipse cx="32" cy="40" rx="8" ry="4.5" fill="#ea580c" />

      {safeVariant === 'shades' ? (
        <g>
          <rect x="19" y="26" width="11" height="7" rx="2" fill="#18181b" />
          <rect x="34" y="26" width="11" height="7" rx="2" fill="#18181b" />
          <line x1="30" y1="29" x2="34" y2="29" stroke="#18181b" strokeWidth="2" />
        </g>
      ) : (
        <g>
          <circle cx="25" cy="29" r="2.5" fill="#18181b" />
          <circle cx="39" cy="29" r="2.5" fill="#18181b" />
        </g>
      )}

      {safeVariant === 'cap' && (
        <g>
          <path d="M16 22 C18 12, 46 12, 48 22 Z" fill="#0369a1" />
          <rect x="14" y="20" width="38" height="4" rx="2" fill="#0284c7" />
        </g>
      )}

      {safeVariant === 'beanie' && (
        <g>
          <path d="M16 23 C18 10, 46 10, 48 23 Z" fill="#6d28d9" />
          <rect x="15" y="20" width="34" height="5" rx="2.5" fill="#5b21b6" />
          <circle cx="32" cy="11" r="3.5" fill="#ede9fe" />
        </g>
      )}

      {safeVariant === 'coffee' && (
        <g>
          <rect x="44" y="38" width="11" height="12" rx="2" fill="#ffffff" stroke="#92400e" strokeWidth="1.5" />
          <path d="M55 41 C59 41, 59 47, 55 47" fill="none" stroke="#92400e" strokeWidth="1.5" />
          <rect x="46" y="40" width="7" height="4" fill="#78350f" />
        </g>
      )}
    </svg>
  );

  if (!name) return svg;

  return (
    <span className="duck-avatar__inline" title={ariaLabel}>
      {svg}
      <span className="duck-avatar__name">{name}</span>
    </span>
  );
}

export function DoneDuckBadge({ count = null }) {
  return (
    <span className="done-duck-badge" title={count !== null ? `${count} done` : 'Done'}>
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#dcfce7" stroke="#15803d" strokeWidth="1.5" />
        <path d="M8 12.5 L11 15.5 L16.5 9.5" fill="none" stroke="#15803d" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span>{count !== null ? count : 'Done'}</span>
    </span>
  );
}
