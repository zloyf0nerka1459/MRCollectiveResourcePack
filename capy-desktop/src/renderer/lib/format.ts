export function formatRelativeTime(iso: string): string {
  const now = Date.now();
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const diffMs = now - then;
  const abs = Math.abs(diffMs);
  const past = diffMs >= 0;

  const seconds = Math.round(abs / 1000);
  if (seconds < 45) return past ? 'just now' : 'in a moment';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return formatUnit(minutes, 'min', past);
  const hours = Math.round(minutes / 60);
  if (hours < 24) return formatUnit(hours, 'hr', past);
  const days = Math.round(hours / 24);
  if (days < 14) return formatUnit(days, 'day', past);
  const weeks = Math.round(days / 7);
  if (weeks < 8) return formatUnit(weeks, 'wk', past);
  const months = Math.round(days / 30);
  if (months < 12) return formatUnit(months, 'mo', past);
  const years = Math.round(days / 365);
  return formatUnit(years, 'yr', past);
}

function formatUnit(value: number, unit: string, past: boolean): string {
  const plural = value === 1 ? '' : 's';
  return past ? `${value} ${unit}${plural} ago` : `in ${value} ${unit}${plural}`;
}

export function formatAbsoluteTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function truncate(text: string, length: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= length) return trimmed;
  return trimmed.slice(0, length - 1).trimEnd() + '…';
}

export function firstLine(text: string): string {
  const idx = text.indexOf('\n');
  return idx >= 0 ? text.slice(0, idx) : text;
}

export function threadTitle(
  title: string | null,
  fallbackContent?: string,
): string {
  if (title && title.trim()) return title.trim();
  if (fallbackContent) {
    return truncate(firstLine(fallbackContent), 60) || 'Untitled thread';
  }
  return 'Untitled thread';
}
