const IST_OFFSET_MS = 330 * 60 * 1000;

/**
 * Parse a SQL DATETIME string stored via SQL GETDATE() (IST wall-clock) and serialized
 * by tedious (useUTC: true) with a trailing "Z" into an exact UTC epoch Date object.
 * Explicit numeric offsets (e.g. "+05:30") are parsed directly.
 */
export const parseIstDbTimestamp = (value) => {
  if (!value) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  const str = String(value).trim();
  if (!str) return null;
  if (/[+-]\d{2}:?\d{2}$/i.test(str)) {
    const explicit = new Date(str);
    return isNaN(explicit.getTime()) ? null : explicit;
  }
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?Z?$/i);
  if (match) {
    const [, y, mo, d, hh, mm, ss = '00'] = match;
    const yNum = Number(y);
    const moNum = Number(mo);
    const dNum = Number(d);
    const hhNum = Number(hh);
    const mmNum = Number(mm);
    const ssNum = Number(ss);
    if (moNum < 1 || moNum > 12 || dNum < 1 || dNum > 31 || hhNum > 23 || mmNum > 59 || ssNum > 59) {
      return null;
    }
    const wallClockUtc = new Date(Date.UTC(yNum, moNum - 1, dNum, hhNum, mmNum, ssNum));
    if (
      isNaN(wallClockUtc.getTime()) ||
      wallClockUtc.getUTCFullYear() !== yNum ||
      wallClockUtc.getUTCMonth() !== moNum - 1 ||
      wallClockUtc.getUTCDate() !== dNum
    ) {
      return null;
    }
    return new Date(wallClockUtc.getTime() - IST_OFFSET_MS);
  }
  const fallback = new Date(str);
  return isNaN(fallback.getTime()) ? null : fallback;
};

/**
 * Format a Date object consistently in Asia/Kolkata (IST) as "DD-MM-YYYY at hh:mm AM/PM".
 */
export const formatIstDateTime = (dateObj) => {
  if (!(dateObj instanceof Date) || isNaN(dateObj.getTime())) {
    return { date: '', time: '', formatted: '' };
  }
  const time = dateObj.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
  const parts = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).formatToParts(dateObj);
  const d = parts.find((p) => p.type === 'day')?.value || '';
  const mo = parts.find((p) => p.type === 'month')?.value || '';
  const y = parts.find((p) => p.type === 'year')?.value || '';
  const date = `${d}-${mo}-${y}`;
  return { date, time, formatted: `${date} at ${time}` };
};
