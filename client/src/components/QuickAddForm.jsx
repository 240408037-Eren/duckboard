import { useState } from 'react';

const TAGS = ['Code', 'Art', 'Audio', 'Design'];

export default function QuickAddForm({ onAdd }) {
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('Code');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    try {
      await onAdd({ title: trimmed, tag, status: 'To Do' });
      setTitle('');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="quick-add" onSubmit={handleSubmit}>
      <input
        type="text"
        className="input quick-add__input"
        placeholder="+ Quick add issue..."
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
          {TAGS.map((item) => (
            <option key={item} value={item}>
              {item}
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
