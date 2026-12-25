/** All dates are plain YYYY-MM-DD strings in Asia/Manila. */
export const today = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(now);
export const monthStart = (d = today()) => d.slice(0, 7) + '-01';
export const monthEnd = (d = today()) => {
  const [y, m] = d.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
};
export const nice = (d?: string | null) =>
  d ? new Date(d.slice(0, 10) + 'T00:00:00Z').toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '';
export const greeting = (now = new Date(), name?: string | null) => {
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Manila', hour: '2-digit', hourCycle: 'h23' }).format(now));
  const hello = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const first = name?.trim().split(/\s+/)[0];
  return first ? `${hello}, ${first}!` : `${hello}!`;
};
