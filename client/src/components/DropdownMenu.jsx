import { useEffect, useRef, useState } from 'react';

export default function DropdownMenu({
  label,
  valueLabel,
  dotColor,
  options = [],
  value,
  onChange,
  align = 'left',
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleKey(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const selected = options.find((opt) => opt.value === value);
  const display = valueLabel || selected?.label || label || 'Select';
  const activeDot = dotColor || selected?.dot;

  return (
    <div className="dd-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`dd-trigger ${open ? 'dd-trigger--open' : ''}`}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        disabled={disabled}
        aria-expanded={open}
      >
        {activeDot && <span className="dd-dot" style={{ background: activeDot }} />}
        <span className="dd-trigger__text">{display}</span>
        <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true" className="dd-chevron">
          <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div className={`dd-menu ${align === 'right' ? 'dd-menu--right' : ''}`} role="listbox">
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={String(opt.value)}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`dd-option ${isSelected ? 'dd-option--active' : ''}`}
                onClick={() => {
                  onChange?.(opt.value);
                  setOpen(false);
                }}
              >
                {opt.dot && <span className="dd-dot" style={{ background: opt.dot }} />}
                <span className="dd-option__label">{opt.label}</span>
                {isSelected && (
                  <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12l5 5L20 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
