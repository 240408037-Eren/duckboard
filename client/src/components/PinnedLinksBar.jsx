import { useState } from 'react';
import { apiRequest } from '../api/client.js';
import StatusBanner from './StatusBanner.jsx';

const MAX_PINNED_LINKS = 8;

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function PinnedLinksBar({
  roomId,
  links = [],
  token = '',
  onLinksChange,
}) {
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const [showPinForm, setShowPinForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [removingId, setRemovingId] = useState('');
  const [error, setError] = useState('');

  const atLimit = links.length >= MAX_PINNED_LINKS;
  const authToken = token || localStorage.getItem('duckboard_token') || '';

  async function handleAddLink(event) {
    event.preventDefault();
    setError('');

    if (atLimit) {
      setError(`A room can have at most ${MAX_PINNED_LINKS} pinned links.`);
      return;
    }

    const trimmedLabel = label.trim();
    const trimmedUrl = url.trim();

    if (!trimmedLabel) {
      setError('Link label is required.');
      return;
    }

    if (trimmedLabel.length > 40) {
      setError('Link label must be at most 40 characters.');
      return;
    }

    if (!isValidHttpUrl(trimmedUrl)) {
      setError('Link URL must start with http:// or https://');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest(`/api/rooms/${roomId}/links`, {
        method: 'POST',
        body: { label: trimmedLabel, url: trimmedUrl },
        token: authToken,
      });
      setLabel('');
      setUrl('');
      setShowPinForm(false);
      onLinksChange?.(data?.links || []);
    } catch (err) {
      setError(err.message || 'Failed to add pinned link.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemoveLink(linkId, linkLabel) {
    if (!window.confirm(`Remove pinned link "${linkLabel}"?`)) return;
    setError('');
    setRemovingId(linkId);
    try {
      const data = await apiRequest(`/api/rooms/${roomId}/links/${linkId}`, {
        method: 'DELETE',
        token: authToken,
      });
      onLinksChange?.(data?.links || links.filter((item) => item.id !== linkId));
    } catch (err) {
      setError(err.message || 'Failed to remove pinned link.');
    } finally {
      setRemovingId('');
    }
  }

  return (
    <section className="pinned-links" aria-label="Pinned links">
      <div className="pinned-links__header">
        <h2 className="pinned-links__title">Pinned Links</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="pinned-links__count">
            {links.length} / {MAX_PINNED_LINKS}
          </span>
          <button
            type="button"
            className="btn btn--ghost"
            style={{ padding: '4px 10px', fontSize: '0.8rem' }}
            disabled={atLimit && !showPinForm}
            onClick={() => {
              setError('');
              setShowPinForm((prev) => !prev);
            }}
            aria-expanded={showPinForm}
          >
            {showPinForm ? 'Close' : '+ Pin'}
          </button>
        </div>
      </div>

      <StatusBanner type="error" message={error} />

      {links.length === 0 ? (
        <p className="pinned-links__empty">No pinned links yet. Click + Pin to add a repo, Figma, or build link.</p>
      ) : (
        <ul className="pinned-links__list">
          {links.map((link) => {
            const safeHref = isValidHttpUrl(link.url) ? link.url : '#';
            return (
              <li key={link.id} className="pinned-links__chip">
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pinned-links__anchor"
                >
                  {link.label}
                </a>
                <button
                  type="button"
                  className="pinned-links__remove"
                  aria-label={`Remove ${link.label}`}
                  disabled={removingId === link.id}
                  onClick={() => handleRemoveLink(link.id, link.label)}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M18 6L6 18M6 6l12 12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {showPinForm && (
        <form className="pinned-links__form pin-popover" onSubmit={handleAddLink} noValidate>
          <input
            type="text"
            className="input"
            placeholder="Label (e.g. Figma)"
            value={label}
            maxLength={40}
            disabled={atLimit || submitting}
            onChange={(e) => setLabel(e.target.value)}
          />
          <input
            type="url"
            className="input pinned-links__url-input"
            placeholder="https://..."
            value={url}
            disabled={atLimit || submitting}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button type="submit" className="btn btn--primary" disabled={atLimit || submitting}>
            {submitting ? 'Adding...' : 'Pin Link'}
          </button>
        </form>
      )}
    </section>
  );
}
