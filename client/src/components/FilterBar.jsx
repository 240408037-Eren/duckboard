import { useState } from 'react';
import { useBoardStore } from '../store/useBoardStore.js';

const DEFAULT_TAGS = ['Code', 'Art', 'Audio', 'Design', 'QA'];
const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];

export default function FilterBar({ tags = DEFAULT_TAGS, members = [], onAddTag }) {
  const q = useBoardStore((s) => s.q);
  const tag = useBoardStore((s) => s.tag);
  const blockedOnly = useBoardStore((s) => s.blockedOnly);
  const assigneeId = useBoardStore((s) => s.assigneeId);
  const priority = useBoardStore((s) => s.priority);
  const sort = useBoardStore((s) => s.sort);

  const setQ = useBoardStore((s) => s.setQ);
  const setTag = useBoardStore((s) => s.setTag);
  const toggleBlockedOnly = useBoardStore((s) => s.toggleBlockedOnly);
  const setAssigneeId = useBoardStore((s) => s.setAssigneeId);
  const setPriority = useBoardStore((s) => s.setPriority);
  const setSort = useBoardStore((s) => s.setSort);
  const resetFilters = useBoardStore((s) => s.resetFilters);

  const [newTag, setNewTag] = useState('');
  const [addingTag, setAddingTag] = useState(false);

  const hasFilters = Boolean(
    q.trim() || tag || blockedOnly || assigneeId || priority || sort !== 'newest'
  );

  async function handleAddTag(e) {
    e.preventDefault();
    const clean = newTag.trim();
    if (!clean || !onAddTag || addingTag) return;
    setAddingTag(true);
    try {
      await onAddTag(clean);
      setNewTag('');
    } finally {
      setAddingTag(false);
    }
  }

  return (
    <section className="filter-bar" aria-label="Board filters">
      <input
        type="search"
        className="input filter-bar__search"
        placeholder="Search title or description..."
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Search issues"
      />

      <div className="filter-bar__tags" role="group" aria-label="Filter by tag">
        {tags.map((item) => {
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

        {onAddTag && tags.length < 12 && (
          <form className="filter-bar__add-tag" onSubmit={handleAddTag}>
            <input
              type="text"
              className="input filter-bar__tag-input"
              placeholder="New tag..."
              value={newTag}
              maxLength={24}
              onChange={(e) => setNewTag(e.target.value)}
              aria-label="New custom tag"
            />
            <button
              type="submit"
              className="btn"
              disabled={!newTag.trim() || addingTag}
            >
              {addingTag ? '...' : 'Add Tag'}
            </button>
          </form>
        )}
      </div>

      <button
        type="button"
        className={`btn ${assigneeId === 'me' ? 'is-active' : ''}`}
        onClick={() => setAssigneeId('me')}
        aria-pressed={assigneeId === 'me'}
      >
        My Tasks
      </button>

      <select
        className="select"
        value={assigneeId}
        onChange={(e) => useBoardStore.setState({ assigneeId: e.target.value })}
        aria-label="Filter by member"
      >
        <option value="">All members</option>
        <option value="me">Assigned to me</option>
        <option value="unassigned">Unassigned</option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </select>

      <select
        className="select"
        value={priority}
        onChange={(e) => setPriority(e.target.value)}
        aria-label="Filter by priority"
      >
        <option value="">All priorities</option>
        {PRIORITIES.map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </select>

      <select
        className="select"
        value={sort}
        onChange={(e) => setSort(e.target.value)}
        aria-label="Sort issues"
      >
        <option value="newest">Sort: Newest</option>
        <option value="priority">Sort: Priority</option>
      </select>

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
          Clear filters
        </button>
      )}
    </section>
  );
}
