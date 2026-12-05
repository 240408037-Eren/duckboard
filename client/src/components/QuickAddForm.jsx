import { useEffect, useRef, useState } from 'react';

const DEFAULT_TAGS = ['Code', 'Art', 'Audio', 'Design', 'QA'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export default function QuickAddForm({ tags = DEFAULT_TAGS, onAdd }) {
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState(tags[0] || 'Code');
  const [priority, setPriority] = useState('Medium');
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (tags.length > 0 && !tags.includes(tag)) {
      setTag(tags[0]);
    }
  }, [tags, tag]);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    try {
      await onAdd({ title: trimmed, tag, priority, status: 'To Do' });
      setTitle('');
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
        placeholder="Quick add issue..."
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={120}
        aria-label="Quick add issue title"
      />
      <div className="quick-add__row">
        <select
          className="select quick-add__select"
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          aria-label="Issue tag"
        >
          {tags.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          className="select quick-add__select"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          aria-label="Issue priority"
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="btn btn--primary quick-add__btn"
          disabled={submitting || !title.trim()}
        >
          {submitting ? 'Adding...' : 'Add'}
        </button>
      </div>
    </form>
  );
}
