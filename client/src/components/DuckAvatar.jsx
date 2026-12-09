export const DUCK_AVATAR_OPTIONS = [
  { id: 'shades', label: 'Cool Shades' },
  { id: 'bow', label: 'Pink Bow' },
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
  const raw = variant || avatar || 'shades';
  const normalized = raw === 'cap' ? 'bow' : raw;
  const safeVariant = DUCK_AVATAR_OPTIONS.some((opt) => opt.id === normalized) ? normalized : 'shades';
  const ariaLabel = name ? `${name} (${safeVariant})` : label;
  const renderSize = name ? Math.min(size, 24) : size;

  const isSmooth = safeVariant === 'beanie';

  const svg = (
    <svg
      width={renderSize}
      height={renderSize}
      viewBox="0 0 64 64"
      role="img"
      aria-label={ariaLabel}
      className="duck-avatar"
    >
      <circle cx="32" cy="32" r="29.5" fill="#141923" stroke="#3D4B66" strokeWidth="2.2" />
      <circle cx="32" cy="32" r="27.2" fill="#1B2333" />

      {isSmooth ? (
        <g>
          <path
            d="M 13.0 52.0 C 10.6 45.2 11.4 37.8 14.8 33.8 C 12.6 30.0 12.2 24.0 14.8 18.8 C 17.4 13.4 23.6 11.0 30.6 11.2 C 38.4 11.4 44.4 15.8 46.0 22.8 C 47.0 27.2 46.0 32.2 43.2 35.8 C 46.0 39.6 46.8 45.6 44.6 51.8 C 39.8 57.2 18.8 57.4 13.0 52.0 Z"
            fill="#FBBF24"
          />
          <path
            d="M 13.8 51.4 C 19.0 56.2 38.8 56.2 43.8 51.4 C 44.8 48.0 44.5 44.6 43.0 42.2 C 37.2 46.5 21.8 46.3 15.0 42.4 C 13.4 44.8 13.1 48.2 13.8 51.4 Z"
            fill="#F59E0B"
          />
        </g>
      ) : (
        <g>
          <path
            d="M 13.0 52.0 C 10.6 45.2 11.4 37.8 14.8 33.8 C 12.6 30.0 12.2 24.0 14.8 18.8 C 16.6 15.2 19.4 12.8 22.0 11.8 C 21.4 9.7 22.5 7.8 24.6 8.0 C 26.1 8.1 27.1 9.3 27.5 10.7 C 28.4 8.4 30.3 7.0 32.2 7.4 C 34.0 7.7 34.7 9.7 34.0 11.8 C 39.8 12.4 44.6 16.4 46.0 22.8 C 47.0 27.2 46.0 32.2 43.2 35.8 C 46.0 39.6 46.8 45.6 44.6 51.8 C 39.8 57.2 18.8 57.4 13.0 52.0 Z"
            fill="#FBBF24"
          />
          <path
            d="M 13.8 51.4 C 19.0 56.2 38.8 56.2 43.8 51.4 C 44.8 48.0 44.5 44.6 43.0 42.2 C 37.2 46.5 21.8 46.3 15.0 42.4 C 13.4 44.8 13.1 48.2 13.8 51.4 Z"
            fill="#F59E0B"
          />
        </g>
      )}

      {safeVariant === 'shades' ? (
        <g>
          <path
            d="M 39.0 28.2 C 43.4 27.6 50.4 26.5 54.2 27.9 C 56.3 28.7 56.5 31.0 54.7 32.7 C 51.8 35.2 45.2 35.8 39.2 34.8 C 37.4 34.5 37.0 32.7 37.6 30.7 Z"
            fill="#F97316"
          />
          <path d="M 42.0 32.2 Q 47.6 33.0 52.9 29.7" fill="none" stroke="#11141A" strokeWidth="1.65" strokeLinecap="round" />
          <path d="M 14.2 23.6 L 20.4 23.2 L 20.4 26.2 L 13.8 26.2 Z" fill="#11141A" />
          <path
            d="M 19.8 21.2 C 19.8 19.9 21.0 19.2 22.8 19.2 L 30.8 19.2 C 32.3 19.2 33.0 20.1 33.0 21.6 L 32.7 24.4 C 32.3 27.6 29.8 29.5 26.4 29.5 C 22.6 29.5 19.8 27.2 19.8 23.8 Z"
            fill="#11141A"
          />
          <path
            d="M 35.8 21.4 C 35.8 20.0 36.7 19.2 38.2 19.2 L 45.0 19.2 C 46.5 19.2 47.3 20.1 47.3 21.6 L 47.0 24.2 C 46.6 27.2 44.5 29.2 41.4 29.2 C 38.2 29.2 35.8 27.1 35.8 23.9 Z"
            fill="#11141A"
          />
          <path d="M 32.0 21.6 Q 34.4 20.5 36.8 21.6" fill="none" stroke="#11141A" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 22.6 25.8 L 26.0 21.2" stroke="#38BDF8" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M 26.2 26.5 L 28.4 23.5" stroke="#BAE6FD" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M 38.6 25.6 L 41.6 21.3" stroke="#38BDF8" strokeWidth="1.9" strokeLinecap="round" />
        </g>
      ) : safeVariant === 'bow' ? (
        <g>
          <path
            d="M 39.0 28.2 C 43.4 27.5 50.4 26.3 54.2 27.8 C 56.3 28.6 56.6 31.0 54.8 32.8 C 52.0 35.4 45.2 36.0 39.2 35.0 C 37.3 34.6 36.9 32.7 37.5 30.6 C 37.8 29.3 38.3 28.4 39.0 28.2 Z"
            fill="#F97316"
          />
          <path d="M 41.2 32.0 Q 46.8 33.4 52.8 30.5" fill="none" stroke="#11141A" strokeWidth="1.65" strokeLinecap="round" />
          <ellipse cx="22.4" cy="30.2" rx="3.2" ry="1.9" fill="#FB7185" opacity="0.55" />
          <ellipse cx="26.0" cy="24.2" rx="2.9" ry="3.5" fill="#11141A" />
          <circle cx="26.9" cy="22.9" r="1.15" fill="#FFFFFF" />
          <path d="M 23.0 21.8 L 21.0 20.5" stroke="#11141A" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M 34.6 24.9 Q 38.0 20.6 41.2 24.9" fill="none" stroke="#11141A" strokeWidth="2.4" strokeLinecap="round" />
          <g transform="translate(17.8 15.2) rotate(-28) scale(1.06)">
            <path d="M -1.5 1.5 L -5.6 8.8 L -1.8 7.4 L 0.2 2.2 Z" fill="#DB2777" />
            <path d="M 1.5 1.5 L 5.6 8.8 L 1.8 7.4 L -0.2 2.2 Z" fill="#DB2777" />
            <path
              d="M -1.0 0.0 C -5.6 -6.2 -11.4 -4.3 -11.0 0.4 C -10.6 5.1 -4.9 6.0 -1.0 1.2 Z"
              fill="#F472B6"
              stroke="#BE185D"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
            <path
              d="M 1.0 0.0 C 5.6 -6.2 11.4 -4.3 11.0 0.4 C 10.6 5.1 4.9 6.0 1.0 1.2 Z"
              fill="#F472B6"
              stroke="#BE185D"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
            <path d="M -2.6 0.4 L -6.8 -0.6" stroke="#BE185D" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M 2.6 0.4 L 6.8 -0.6" stroke="#BE185D" strokeWidth="1.2" strokeLinecap="round" />
            <rect x="-2.7" y="-2.5" width="5.4" height="5.0" rx="2.0" fill="#FB7185" stroke="#BE185D" strokeWidth="1.1" />
            <circle cx="-0.6" cy="-0.6" r="0.9" fill="#FCE7F3" />
          </g>
        </g>
      ) : safeVariant === 'beanie' ? (
        <g>
          <path
            d="M 39.0 28.2 C 43.4 27.5 50.4 26.3 54.2 27.8 C 56.3 28.6 56.6 31.0 54.8 32.8 C 52.0 35.4 45.2 36.0 39.2 35.0 C 37.3 34.6 36.9 32.7 37.5 30.6 C 37.8 29.3 38.3 28.4 39.0 28.2 Z"
            fill="#F97316"
          />
          <path d="M 41.2 32.0 Q 46.8 33.4 52.8 30.5" fill="none" stroke="#11141A" strokeWidth="1.65" strokeLinecap="round" />
          <ellipse cx="25.8" cy="27.4" rx="2.5" ry="2.2" fill="#11141A" />
          <circle cx="26.5" cy="26.6" r="0.85" fill="#FFFFFF" />
          <path d="M 22.8 25.4 Q 25.8 23.6 28.8 25.4" fill="none" stroke="#11141A" strokeWidth="1.6" strokeLinecap="round" />
          <ellipse cx="37.8" cy="27.4" rx="2.3" ry="2.0" fill="#11141A" />
          <circle cx="38.4" cy="26.6" r="0.8" fill="#FFFFFF" />
          <path d="M 35.0 25.5 Q 37.8 23.8 40.4 25.5" fill="none" stroke="#11141A" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="30.0" cy="8.8" r="3.6" fill="#F3F6FC" stroke="#CBD5E1" strokeWidth="1.0" />
          <path d="M 14.4 19.2 C 15.8 10.0 43.8 9.8 45.4 19.2 Z" fill="#7C3AED" />
          <path d="M 23.8 11.8 Q 22.4 15.0 22.0 17.8" fill="none" stroke="#5B21B6" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M 30.2 11.2 L 30.2 17.8" fill="none" stroke="#5B21B6" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M 36.8 12.0 Q 38.0 15.0 38.4 17.8" fill="none" stroke="#5B21B6" strokeWidth="1.3" strokeLinecap="round" />
          <rect x="12.8" y="16.4" width="34.2" height="5.6" rx="2.8" fill="#8B5CF6" stroke="#5B21B6" strokeWidth="1.2" />
          <line x1="19.6" y1="17.4" x2="19.6" y2="21.0" stroke="#6D28D9" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="26.4" y1="17.4" x2="26.4" y2="21.0" stroke="#6D28D9" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="33.4" y1="17.4" x2="33.4" y2="21.0" stroke="#6D28D9" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="40.2" y1="17.4" x2="40.2" y2="21.0" stroke="#6D28D9" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <path
            d="M 39.0 28.2 C 43.4 27.5 50.4 26.3 54.2 27.8 C 56.3 28.6 56.6 31.0 54.8 32.8 C 52.0 35.4 45.2 36.0 39.2 35.0 C 37.3 34.6 36.9 32.7 37.5 30.6 C 37.8 29.3 38.3 28.4 39.0 28.2 Z"
            fill="#F97316"
          />
          <path d="M 41.2 32.0 Q 46.8 33.4 52.8 30.5" fill="none" stroke="#11141A" strokeWidth="1.65" strokeLinecap="round" />
          <circle cx="25.2" cy="23.4" r="3.3" fill="#11141A" />
          <circle cx="26.3" cy="22.1" r="1.25" fill="#FFFFFF" />
          <circle cx="24.1" cy="24.6" r="0.6" fill="#FFFFFF" />
          <circle cx="37.2" cy="23.4" r="3.0" fill="#11141A" />
          <circle cx="38.2" cy="22.2" r="1.15" fill="#FFFFFF" />
          <path d="M 21.6 18.6 Q 25.0 16.9 28.2 18.6" fill="none" stroke="#11141A" strokeWidth="1.45" strokeLinecap="round" />
          <path d="M 34.2 18.8 Q 37.2 17.1 40.0 18.8" fill="none" stroke="#11141A" strokeWidth="1.45" strokeLinecap="round" />
          <path d="M 48.6 43.8 C 53.2 43.8 53.2 50.8 48.6 50.8" fill="none" stroke="#F3F6FC" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="33.2" y="40.6" width="15.8" height="13.6" rx="3.0" fill="#F3F6FC" stroke="#364258" strokeWidth="1.2" />
          <rect x="33.8" y="45.2" width="14.6" height="4.0" fill="#38BDF8" />
          <ellipse cx="41.1" cy="41.6" rx="6.6" ry="1.7" fill="#78350F" />
          <path d="M 38.2 39.2 Q 37.0 37.6 38.2 36.2" fill="none" stroke="#FDE68A" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M 43.6 39.2 Q 44.8 37.6 43.6 36.2" fill="none" stroke="#FDE68A" strokeWidth="1.7" strokeLinecap="round" />
          <ellipse cx="32.4" cy="47.6" rx="3.6" ry="2.5" fill="#FBBF24" stroke="#D97706" strokeWidth="1.2" />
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
        <circle cx="12" cy="12" r="10" fill="rgba(52, 211, 153, 0.18)" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M8 12.5 L11 15.5 L16.5 9.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span>{count !== null ? count : 'Done'}</span>
    </span>
  );
}
