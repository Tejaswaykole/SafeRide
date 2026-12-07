// Indian Standard Time (IST: UTC+05:30) Formatting Utilities

export function parseDateInput(dateInput?: string | number | Date | null): Date | null {
  if (dateInput == null || dateInput === '') return null;
  if (dateInput instanceof Date) {
    return isNaN(dateInput.getTime()) ? null : dateInput;
  }
  if (typeof dateInput === 'number') {
    const d = new Date(dateInput);
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof dateInput === 'string') {
    let s = dateInput.trim();
    if (/^\d+$/.test(s)) {
      const d = new Date(Number(s));
      return isNaN(d.getTime()) ? null : d;
    }
    if ((s.includes('T') || s.includes('-')) && !s.endsWith('Z') && !/[+-]\d{2}(:\d{2})?$/.test(s)) {
      if (!s.includes('T') && s.includes(' ')) {
        s = s.replace(' ', 'T');
      }
      s = s + 'Z';
    }
    const d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }
  return null;
}

export function formatISTTime(dateInput?: string | number | Date | null): string {
  const d = parseDateInput(dateInput);
  if (!d) return '--:--:--';
  return (
    d.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }) + ' IST'
  );
}

export function formatISTDateTime(dateInput?: string | number | Date | null): string {
  const d = parseDateInput(dateInput);
  if (!d) return '--';
  return (
    d.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }) + ' IST'
  );
}
