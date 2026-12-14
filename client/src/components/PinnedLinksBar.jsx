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
  const [confirmRemoveId, setConfirmRemoveId] = useState('');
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

  async function handleRemoveLink(linkId) {
    setError('');
    setRemovingId(linkId);
    try {
      const data = await apiRequest(`/api/rooms/${roomId}/links/${linkId}`, {
        method: 'DELETE',
        token: authToken,
      });
      setConfirmRemoveId('');
      onLinksChange?.(data?.links || links.filter((item) => item.id !== linkId));
    } catch (err) {
      setError(err.message || 'Failed to remove pinned link.');
    } finally {
      setRemovingId('');
    }
  }

  return (
    <section className="pinned-links" aria-label="Pinned links">
      <div className="pinned-links__strip">
        <span className="pinned-links__label">Links ({links.length}/{MAX_PINNED_LINKS})</span>

        <ul className="pinned-links__list">
          {links.map((link) => {
            const safeHref = isValidHttpUrl(link.url) ? link.url : '#';
            const isConfirming = confirmRemoveId === link.id;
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
                {isConfirming ? (
                  <span className="pinned-links__confirm">
                    <button
                      type="button"
                      className="btn-link btn-link--danger"
                      disabled={removingId === link.id}
                      onClick={() => handleRemoveLink(link.id)}
                    >
                      Remove
                    </button>
                    <button
                      type="button"
                      className="btn-link"
                      onClick={() => setConfirmRemoveId('')}
                    >
                      No
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    className="pinned-links__remove"
                    aria-label={`Remove ${link.label}`}
                    onClick={() => setConfirmRemoveId(link.id)}
                  >
                    <svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        d="M18 6L6 18M6 6l12 12"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                )}
              </li>
            );
          })}
        </ul>

        <button
          type="button"
          className="btn btn--ghost pinned-links__add-btn"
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

      <StatusBanner type="error" message={error} />

      {showPinForm && (
        <form className="pinned-links__form pin-popover" onSubmit={handleAddLink} noValidate>
          <input
            type="text"
            className="input"
            placeholder="Label (e.g. Figma)"
            value={label}
            maxLength={40}
            onChange={(e) => setLabel(e.target.value)}
            aria-label="Pinned link label"
          />
          <input
            type="url"
            className="input"
            placeholder="https://..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            aria-label="Pinned link URL"
          />
          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting ? 'Pinning...' : 'Pin'}
          </button>
        </form>
      )}
    </section>
  );
}
