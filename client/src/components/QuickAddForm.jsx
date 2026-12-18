import { useEffect, useRef, useState } from 'react';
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
  const [tag, setTag] = useState(tags[0] || '');
  const [priority, setPriority] = useState('Medium');
  const [assignees, setAssignees] = useState([]);
  const [assignOpen, setAssignOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const didInitTag = useRef(tags.length > 0);
  const inputRef = useRef(null);
  const assignRef = useRef(null);

  useEffect(() => {
    if (tags.length === 0) {
      setTag('');
    } else if (!didInitTag.current) {
      didInitTag.current = true;
      setTag(tags[0]);
    } else if (tag && !tags.includes(tag)) {
      setTag(tags[0]);
    }
  }, [tags, tag]);

  useEffect(() => {
    if (!assignOpen) return;
    function handleOutside(e) {
      if (assignRef.current && !assignRef.current.contains(e.target)) {
        setAssignOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [assignOpen]);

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
        tag,
        priority,
        assignees,
        status: initialStatus,
      });
      setTitle('');
      setAssignees([]);
      setAssignOpen(false);
      inputRef.current?.focus();
    } finally {
      setSubmitting(false);
    }
  }

  const tagOptions = [
    { value: '', label: 'No tag' },
    ...tags.map((item) => ({ value: item, label: item })),
  ];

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
          <DropdownMenu
            value={tag}
            onChange={setTag}
            options={tagOptions}
            label="Tag"
          />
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
