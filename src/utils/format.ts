export const formatINR = (n: number): string => {
  const value = Math.round(n);
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(2)}Cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(2)}L`;
  if (value >= 1000) return `₹${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`;
  return `₹${value}`;
};

export const formatINRExact = (n: number): string =>
  `₹${Math.round(n).toLocaleString('en-IN')}`;

export const formatTime = (iso: string): string =>
  new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

export const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

export const getSessionMinutes = (
  startTime: string,
  minutesUsed: number,
  isRunning: boolean,
  now = Date.now(),
): number => {
  if (!isRunning) return Math.max(0, minutesUsed);
  const startedAt = new Date(startTime).getTime();
  if (!Number.isFinite(startedAt)) return Math.max(0, minutesUsed);
  const elapsed = Math.max(0, Math.floor((now - startedAt) / 60_000));
  return Math.max(0, minutesUsed) + elapsed;
};

export const formatDuration = (minutes: number): string => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h <= 0) return `${m}m`;
  return `${h}h ${m}m`;
};

export const relativeTime = (iso: string): string => {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
};
