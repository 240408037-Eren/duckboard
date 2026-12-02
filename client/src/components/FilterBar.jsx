import { useBoardStore } from '../store/useBoardStore.js';

const TAGS = ['Code', 'Art', 'Audio', 'Design'];

export default function FilterBar() {
  const q = useBoardStore((s) => s.q);
  const tag = useBoardStore((s) => s.tag);
  const blockedOnly = useBoardStore((s) => s.blockedOnly);
  const setQ = useBoardStore((s) => s.setQ);
  const setTag = useBoardStore((s) => s.setTag);
  const toggleBlockedOnly = useBoardStore((s) => s.toggleBlockedOnly);
  const resetFilters = useBoardStore((s) => s.resetFilters);

  const hasFilters = Boolean(q.trim() || tag || blockedOnly);

  return (
    <section className="filter-bar" aria-label="Board filters">
      <input
        type="search"
        className="input filter-bar__search"
        placeholder="Search issues..."
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Search issues by title"
      />

      <div className="filter-bar__tags" role="group" aria-label="Filter by tag">
        {TAGS.map((item) => {
          const active = tag === item;
          return (
            <button
              key={item}
              type="button"
              className={`tag-pill tag-pill--${item.toLowerCase()} ${active ? 'is-active' : ''}`}
              onClick={() => setTag(item)}
              aria-pressed={active}
            >
              {item}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className={`btn filter-bar__blocked ${blockedOnly ? 'is-active' : ''}`}
        onClick={toggleBlockedOnly}
        aria-pressed={blockedOnly}
      >
        Blocked only
      </button>

      {hasFilters && (
        <button type="button" className="btn btn--ghost" onClick={resetFilters}>
          Clear
        </button>
      )}
    </section>
  );
}
