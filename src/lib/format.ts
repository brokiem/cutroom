export function formatDuration(totalSeconds: number | null | undefined): string {
  if (totalSeconds === null || totalSeconds === undefined) return '--:--';
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '--:--';
  const rounded = Math.floor(totalSeconds);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const seconds = rounded % 60;
  const pad = (value: number) => String(value).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}

export function formatRelativeDate(date: Date | null): string {
  if (!date) return 'just now';
  const diffMs = Date.now() - date.getTime();
  if (diffMs < 0) return 'just now';
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function padCount(count: number): string {
  return String(count).padStart(2, '0');
}

export function initialsFromEmail(email: string | null | undefined): string {
  if (!email) return 'C';
  return email.slice(0, 2).toUpperCase();
}

/** Normalises text for accent- and case-insensitive searching. */
export function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const TYPE_PALETTE = [
  '#ff7a59',
  '#f2c14e',
  '#7dd3a8',
  '#74a7ff',
  '#d58cff',
  '#ff8fb1',
  '#65d9d1',
  '#c0e05a',
  '#e8a87c',
  '#9db4ff',
];

/** Stable colour per music type so the list can be scanned at a glance. */
export function typeColor(type: string): string {
  let hash = 0;
  for (let index = 0; index < type.length; index += 1) {
    hash = (hash * 31 + type.charCodeAt(index)) >>> 0;
  }
  return TYPE_PALETTE[hash % TYPE_PALETTE.length];
}
