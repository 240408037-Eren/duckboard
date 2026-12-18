import { useEffect, useRef, useState } from 'react';
import { getTagStyle } from '../utils/tagColors.js';
import DropdownMenu from './DropdownMenu.jsx';
import DuckAvatar from './DuckAvatar.jsx';

const PRIORITIES = [
  { value: 'Low', label: 'Low', dot: '#64748b' },
  { value: 'Medium', label: 'Medium', dot: '#38bdf8' },
  { value: 'High', label: 'High', dot: '#f59e0b' },
  { value: 'Critical', label: 'Critical', dot: '#ef4444' },
];

export default function QuickAddForm({ tags = [], members = [], initialStatus = 'To Do', onAdd }) {
  const [title, setTitle] = useState('');
  const [selectedTags, setSelectedTags] = useState(tags.length > 0 ? [tags[0]] : []);
  const [priority, setPriority] = useState('Medium');
  const [assignees, setAssignees] = useState([]);
  const [tagOpen, setTagOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const didInitTag = useRef(tags.length > 0);
  const inputRef = useRef(null);
  const tagRef = useRef(null);
  const assignRef = useRef(null);

  useEffect(() => {
    if (tags.length === 0) {
      setSelectedTags([]);
    } else if (!didInitTag.current) {
      didInitTag.current = true;
      setSelectedTags([tags[0]]);
    } else {
      setSelectedTags((prev) => prev.filter((t) => tags.includes(t)));
    }
  }, [tags]);

  useEffect(() => {
    if (!assignOpen && !tagOpen) return;
    function handleOutside(e) {
      if (assignOpen && assignRef.current && !assignRef.current.contains(e.target)) {
        setAssignOpen(false);
      }
      if (tagOpen && tagRef.current && !tagRef.current.contains(e.target)) {
        setTagOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [assignOpen, tagOpen]);

  function toggleTag(item) {
    setSelectedTags((prev) => {
      if (prev.includes(item)) return prev.filter((t) => t !== item);
      if (prev.length >= 6) return prev;
      return [...prev, item];
    });
  }

  function toggleAssignee(id) {
    const idStr = String(id);
    setAssignees((prev) =>
      prev.includes(idStr) ? prev.filter((item) => item !== idStr) : [...prev, idStr]
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    try {
      await onAdd({
        title: trimmed,
        tags: selectedTags,
        tag: selectedTags[0] || '',
        priority,
        assignees,
        status: initialStatus,
      });
      setTitle('');
      setAssignees([]);
      setAssignOpen(false);
      setTagOpen(false);
      inputRef.current?.focus();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="quick-add" onSubmit={handleSubmit}>
      <input
        ref={inputRef}
        type="text"
        className="input quick-add__input"
        placeholder="Quick add task..."
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={120}
        aria-label="Quick add issue title"
      />
      <div className="quick-add__row">
        {tags.length > 0 && (
          <div className="quick-add__assign-wrap" ref={tagRef}>
            <button
              type="button"
              className={`btn btn--ghost quick-add__assign-btn ${selectedTags.length > 0 ? 'is-active' : ''}`}
              onClick={() => setTagOpen((prev) => !prev)}
              title="Select tags (up to 6)"
            >
              {selectedTags.length === 0
                ? 'No tag'
                : selectedTags.length === 1
                  ? selectedTags[0]
                  : `${selectedTags[0]} +${selectedTags.length - 1}`}
            </button>

            {tagOpen && (
              <div className="card-popover card-popover--left" role="dialog" aria-label="Select tags">
                <div className="card-popover__title">Tags ({selectedTags.length}/6)</div>
                {tags.map((item) => {
                  const checked = selectedTags.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      className={`card-popover__item ${checked ? 'is-selected' : ''}`}
                      onClick={() => toggleTag(item)}
                    >
                      <span className="tag-pill" style={getTagStyle(item)}>
                        {item}
                      </span>
                      {checked && <span className="card-popover__check">✓</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
        <DropdownMenu
          value={priority}
          onChange={setPriority}
          options={PRIORITIES}
          label="Priority"
        />

        {members.length > 0 && (
          <div className="quick-add__assign-wrap" ref={assignRef}>
            <button
              type="button"
              className={`btn btn--ghost quick-add__assign-btn ${assignees.length > 0 ? 'is-active' : ''}`}
              onClick={() => setAssignOpen((prev) => !prev)}
              title="Assign teammates"
            >
              {assignees.length > 0 ? `@${assignees.length}` : '+ Assign'}
            </button>

            {assignOpen && (
              <div className="card-popover card-popover--left" role="dialog" aria-label="Assign on create">
                <div className="card-popover__title">Assign teammates</div>
                {members.map((m) => {
                  const checked = assignees.includes(String(m.id));
                  return (
                    <button
                      key={m.id}
                      type="button"
                      className={`card-popover__item ${checked ? 'is-selected' : ''}`}
                      onClick={() => toggleAssignee(m.id)}
                    >
                      <DuckAvatar variant={m.avatar} size={18} label={m.name} />
                      <span>{m.name}</span>
                      {checked && <span className="card-popover__check">✓</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <button
          type="submit"
          className="btn btn--primary quick-add__btn"
          disabled={submitting || !title.trim()}
        >
          {submitting ? '...' : 'Add'}
        </button>
      </div>
    </form>
  );
}
