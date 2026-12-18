import { useEffect, useRef, useState } from 'react';
import { useBoardStore } from '../store/useBoardStore.js';
import { getTagStyle } from '../utils/tagColors.js';
import DuckAvatar from './DuckAvatar.jsx';

const PRIORITIES = [
  { value: '', label: 'Any', dot: null },
  { value: 'Critical', label: 'Critical', dot: '#ef4444' },
  { value: 'High', label: 'High', dot: '#f59e0b' },
  { value: 'Medium', label: 'Medium', dot: '#38bdf8' },
  { value: 'Low', label: 'Low', dot: '#64748b' },
];

function slugifyTag(name) {
  return String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

export default function FilterBar({
  tags = [],
  members = [],
  currentUserId = '',
  onAddTag,
  onRemoveTag,
  onClearAllTags,
}) {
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

  const [menuOpen, setMenuOpen] = useState(false);
  const [memberMenuOpen, setMemberMenuOpen] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [tagError, setTagError] = useState('');
  const [savingTag, setSavingTag] = useState(false);
  const [confirmRemoveTag, setConfirmRemoveTag] = useState(null);
  const [confirmClearTags, setConfirmClearTags] = useState(false);
  const menuRef = useRef(null);
  const memberMenuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen && !memberMenuOpen) return;
    function handleOutside(e) {
      if (menuOpen && menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
        setConfirmRemoveTag(null);
        setConfirmClearTags(false);
      }
      if (memberMenuOpen && memberMenuRef.current && !memberMenuRef.current.contains(e.target)) {
        setMemberMenuOpen(false);
      }
    }
    function handleKey(e) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setMemberMenuOpen(false);
        setConfirmRemoveTag(null);
        setConfirmClearTags(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen, memberMenuOpen]);

  const hasFilters = Boolean(
    q.trim() || tag || blockedOnly || assigneeId || priority || sort !== 'newest'
  );
  const popoverActiveCount = (priority ? 1 : 0) + (sort !== 'newest' ? 1 : 0);

  async function handleAddTag(e) {
    e.preventDefault();
    setTagError('');
    const clean = newTag.trim();
    if (!clean) {
      setTagError('Enter a tag name.');
      return;
    }
    if (clean.length > 24) {
      setTagError('Tag must be at most 24 characters.');
      return;
    }
    if (tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setTagError(`"${clean}" already exists.`);
      return;
    }
    if (!onAddTag || savingTag) return;
    setSavingTag(true);
    try {
      await onAddTag(clean);
      setNewTag('');
    } finally {
      setSavingTag(false);
    }
  }

  return (
    <section className="filter-bar" aria-label="Board filters">
      <input
        type="search"
        className="input filter-bar__search"
        placeholder="Search tasks..."
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Search issues"
      />

      {members.length > 0 && (() => {
        const meMember = members.find((m) => currentUserId && String(m.id) === String(currentUserId));
        const selectedMember = members.find((m) => String(m.id) === String(assigneeId));
        const youActive = Boolean(
          meMember && (assigneeId === meMember.id || assigneeId === 'me')
        );
        return (
          <div className="member-strip" role="group" aria-label="Filter by member">
            <button
              type="button"
              className={`member-strip__pill ${assigneeId === '' ? 'is-active' : ''}`}
              onClick={() => useBoardStore.setState({ assigneeId: '' })}
            >
              All
            </button>
            {meMember && (
              <button
                type="button"
                className={`member-strip__avatar ${youActive ? 'is-active' : ''}`}
                onClick={() => setAssigneeId(meMember.id)}
                title={`${meMember.name} (You)`}
                aria-pressed={youActive}
              >
                <DuckAvatar variant={meMember.avatar} size={20} label={meMember.name} />
                <span className="member-strip__you">You</span>
              </button>
            )}
            <button
              type="button"
              className={`member-strip__pill ${assigneeId === 'unassigned' ? 'is-active' : ''}`}
              onClick={() => setAssigneeId('unassigned')}
              title="Show unassigned tasks"
              aria-pressed={assigneeId === 'unassigned'}
            >
              Unassigned
            </button>
            <div className="member-picker-wrap" ref={memberMenuRef}>
              <button
                type="button"
                className={`member-strip__stack-btn ${selectedMember && !youActive ? 'is-active' : ''}`}
                onClick={() => setMemberMenuOpen((prev) => !prev)}
                aria-expanded={memberMenuOpen}
                title="Choose member"
              >
                <span className="avatar-stack">
                  {members.slice(0, 3).map((m) => (
                    <span key={m.id} className="avatar-stack__item">
                      <DuckAvatar variant={m.avatar} size={20} label={m.name} />
                    </span>
                  ))}
                </span>
                <span>{selectedMember && !youActive ? selectedMember.name : 'Members'}</span>
              </button>
              {memberMenuOpen && (
                <div className="member-picker-menu" role="menu" aria-label="Team members">
                  {members.map((m) => {
                    const isMe = currentUserId && String(m.id) === String(currentUserId);
                    const active = assigneeId === m.id || (isMe && assigneeId === 'me');
                    return (
                      <button
                        key={m.id}
                        type="button"
                        role="menuitem"
                        className={`member-picker-menu__item ${active ? 'is-active' : ''}`}
                        onClick={() => {
                          setAssigneeId(m.id);
                          setMemberMenuOpen(false);
                        }}
                      >
                        <DuckAvatar variant={m.avatar} size={22} label={m.name} />
                        <span>{isMe ? `${m.name} (You)` : m.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {tags.length > 0 && (
        <div className="filter-bar__tags" role="group" aria-label="Filter by tag">
          <button
            type="button"
            className={`tag-pill tag-pill--all ${tag === '' ? 'is-active' : ''}`}
            onClick={() => useBoardStore.setState({ tag: '' })}
          >
            All
          </button>
          {tags.map((item) => {
            const active = tag === item;
            return (
              <button
                key={item}
                type="button"
                className={`tag-pill tag-pill--${slugifyTag(item)} ${active ? 'is-active' : ''}`}
                style={getTagStyle(item)}
                onClick={() => setTag(item)}
                aria-pressed={active}
              >
                {item}
              </button>
            );
          })}
        </div>
      )}

      <button
        type="button"
        className={`btn filter-bar__blocked ${blockedOnly ? 'is-active' : ''}`}
        onClick={toggleBlockedOnly}
        aria-pressed={blockedOnly}
      >
        Blocked
      </button>

      <div className="filter-popover-wrap" ref={menuRef}>
        <button
          type="button"
          className={`btn ${menuOpen || popoverActiveCount > 0 ? 'is-active' : ''}`}
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
        >
          <span>Filters</span>
          {popoverActiveCount > 0 && <span className="filter-dot-count">{popoverActiveCount}</span>}
        </button>

        {menuOpen && (
          <div className="filter-popover" role="dialog" aria-label="More filters and tags">
            <div className="filter-popover__section">
              <span className="field__label">Priority</span>
              <div className="filter-popover__pills">
                {PRIORITIES.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    className={`mini-pill ${priority === p.value ? 'is-active' : ''}`}
                    onClick={() => setPriority(p.value)}
                  >
                    {p.dot && <span className="dd-dot" style={{ background: p.dot }} />}
                    <span>{p.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-popover__section">
              <span className="field__label">Sort Order</span>
              <div className="filter-popover__pills">
                <button
                  type="button"
                  className={`mini-pill ${sort === 'newest' ? 'is-active' : ''}`}
                  onClick={() => setSort('newest')}
                >
                  Newest
                </button>
                <button
                  type="button"
                  className={`mini-pill ${sort === 'priority' ? 'is-active' : ''}`}
                  onClick={() => setSort('priority')}
                >
                  Priority
                </button>
              </div>
            </div>

            <div className="filter-popover__section">
              <div className="filter-popover__row-head">
                <span className="field__label">Room Tags ({tags.length}/12)</span>
                {tags.length > 0 && onClearAllTags && (
                  confirmClearTags ? (
                    <span className="tag-confirm-inline">
                      <button
                        type="button"
                        className="btn-link btn-link--danger"
                        onClick={() => {
                          setConfirmClearTags(false);
                          onClearAllTags();
                        }}
                      >
                        Confirm clear
                      </button>
                      <button
                        type="button"
                        className="btn-link"
                        onClick={() => setConfirmClearTags(false)}
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="btn-link btn-link--danger"
                      onClick={() => {
                        setConfirmRemoveTag(null);
                        setConfirmClearTags(true);
                      }}
                    >
                      Clear all
                    </button>
                  )
                )}
              </div>

              {tags.length > 0 && (
                <div className="manage-tags-list">
                  {tags.map((item) => (
                    <span
                      key={item}
                      className={`tag-pill tag-pill--${slugifyTag(item)}`}
                      style={getTagStyle(item)}
                    >
                      <span>{item}</span>
                      {onRemoveTag && (
                        <button
                          type="button"
                          className="tag-pill__remove"
                          onClick={() => {
                            setConfirmClearTags(false);
                            setConfirmRemoveTag(item);
                          }}
                          aria-label={`Remove tag ${item}`}
                        >
                          ×
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              )}

              {confirmRemoveTag && onRemoveTag && (
                <div className="tag-delete-confirm">
                  <span>Delete tag &ldquo;{confirmRemoveTag}&rdquo; from room?</span>
                  <div className="tag-delete-confirm__actions">
                    <button
                      type="button"
                      className="btn btn--danger btn--xs"
                      onClick={() => {
                        const target = confirmRemoveTag;
                        setConfirmRemoveTag(null);
                        onRemoveTag(target);
                      }}
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      className="btn btn--xs"
                      onClick={() => setConfirmRemoveTag(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {onAddTag && tags.length < 12 && (
                <form className="filter-bar__add-tag" onSubmit={handleAddTag}>
                  <input
                    type="text"
                    className="input filter-bar__tag-input"
                    placeholder="Add tag..."
                    value={newTag}
                    maxLength={25}
                    onChange={(e) => {
                      setNewTag(e.target.value);
                      if (tagError) setTagError('');
                    }}
                    aria-label="New custom tag"
                  />
                  <button
                    type="submit"
                    className="btn"
                    disabled={savingTag}
                  >
                    {savingTag ? '...' : 'Add'}
                  </button>
                </form>
              )}
              {tagError && <p className="filter-popover__error">{tagError}</p>}
            </div>
          </div>
        )}
      </div>

      {hasFilters && (
        <button type="button" className="btn btn--ghost" onClick={resetFilters}>
          Reset ×
        </button>
      )}
    </section>
  );
}
