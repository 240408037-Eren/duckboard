const PRESET_TAG_STYLES = {
  code: { color: '#7dd3fc', background: 'rgba(56, 189, 248, 0.14)', borderColor: 'rgba(56, 189, 248, 0.35)' },
  backend: { color: '#7dd3fc', background: 'rgba(56, 189, 248, 0.14)', borderColor: 'rgba(56, 189, 248, 0.35)' },
  frontend: { color: '#93c5fd', background: 'rgba(59, 130, 246, 0.14)', borderColor: 'rgba(59, 130, 246, 0.35)' },
  art: { color: '#d8b4fe', background: 'rgba(168, 85, 247, 0.15)', borderColor: 'rgba(168, 85, 247, 0.35)' },
  audio: { color: '#5eead4', background: 'rgba(20, 184, 166, 0.14)', borderColor: 'rgba(20, 184, 166, 0.35)' },
  design: { color: '#f9a8d4', background: 'rgba(236, 72, 153, 0.14)', borderColor: 'rgba(236, 72, 153, 0.35)' },
  qa: { color: '#fde047', background: 'rgba(234, 179, 8, 0.14)', borderColor: 'rgba(234, 179, 8, 0.35)' },
  build: { color: '#fcd34d', background: 'rgba(245, 158, 11, 0.14)', borderColor: 'rgba(245, 158, 11, 0.35)' },
  pitch: { color: '#fdba74', background: 'rgba(249, 115, 22, 0.14)', borderColor: 'rgba(249, 115, 22, 0.35)' },
  demo: { color: '#86efac', background: 'rgba(34, 197, 94, 0.14)', borderColor: 'rgba(34, 197, 94, 0.35)' },
  setup: { color: '#cbd5e1', background: 'rgba(148, 163, 184, 0.15)', borderColor: 'rgba(148, 163, 184, 0.35)' },
  docs: { color: '#a5b4fc', background: 'rgba(99, 102, 241, 0.15)', borderColor: 'rgba(99, 102, 241, 0.35)' },
  review: { color: '#67e8f9', background: 'rgba(6, 182, 212, 0.14)', borderColor: 'rgba(6, 182, 212, 0.35)' },
};

const CUSTOM_PALETTE = [
  { color: '#7dd3fc', background: 'rgba(56, 189, 248, 0.14)', borderColor: 'rgba(56, 189, 248, 0.35)' },
  { color: '#d8b4fe', background: 'rgba(168, 85, 247, 0.15)', borderColor: 'rgba(168, 85, 247, 0.35)' },
  { color: '#5eead4', background: 'rgba(20, 184, 166, 0.14)', borderColor: 'rgba(20, 184, 166, 0.35)' },
  { color: '#f9a8d4', background: 'rgba(236, 72, 153, 0.14)', borderColor: 'rgba(236, 72, 153, 0.35)' },
  { color: '#fcd34d', background: 'rgba(245, 158, 11, 0.14)', borderColor: 'rgba(245, 158, 11, 0.35)' },
  { color: '#86efac', background: 'rgba(34, 197, 94, 0.14)', borderColor: 'rgba(34, 197, 94, 0.35)' },
  { color: '#a5b4fc', background: 'rgba(99, 102, 241, 0.15)', borderColor: 'rgba(99, 102, 241, 0.35)' },
  { color: '#fdba74', background: 'rgba(249, 115, 22, 0.14)', borderColor: 'rgba(249, 115, 22, 0.35)' },
];

export function getTagStyle(tag) {
  const key = String(tag || '').trim().toLowerCase();
  if (!key) return undefined;
  if (PRESET_TAG_STYLES[key]) return PRESET_TAG_STYLES[key];
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return CUSTOM_PALETTE[hash % CUSTOM_PALETTE.length];
}

export function getIssueTags(issue) {
  if (Array.isArray(issue?.tags) && issue.tags.length > 0) {
    return issue.tags;
  }
  return issue?.tag ? [issue.tag] : [];
}
