/**
 * Accurate multi-session time formatting & certificate ID helpers.
 */

export function formatDurationHMS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return [hours, minutes, seconds].map((v) => String(v).padStart(2, '0')).join(':');
}

export function formatDateTimeReadable(isoString?: string): string {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatDateOnly(isoString?: string): string {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function generateVerificationId(studentNameOrId: string): string {
  const year = new Date().getFullYear();
  const words = (studentNameOrId || 'BCC')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const tag =
    words.length >= 2
      ? (words[0][0] + words[words.length - 1].slice(0, 3)).replace(/[^a-zA-Z0-9]/g, '').toUpperCase().padEnd(4, 'X')
      : (studentNameOrId || 'BCC1').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4).padEnd(4, 'X');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 6; i++) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  return `BCC-CBIS15-${year}-${tag}-${rand}`;
}
