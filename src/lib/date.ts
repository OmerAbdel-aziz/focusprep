const dayHeadingFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
});

const targetDateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const monthDayFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

const timeFormat = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
});

export function toDateOnly(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateOnly(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function startOfDay(date = new Date()): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function startOfWeek(date = new Date()): Date {
  const next = startOfDay(date);
  const dayIndex = (next.getDay() + 6) % 7;
  next.setDate(next.getDate() - dayIndex);
  return next;
}

export function endOfWeek(date = new Date()): Date {
  const next = startOfWeek(date);
  next.setDate(next.getDate() + 7);
  return next;
}

export function daysUntil(dateOnly: string, from = new Date()): number | null {
  const target = parseDateOnly(dateOnly);
  if (!target) return null;
  const start = startOfDay(from);
  return Math.round((target.getTime() - start.getTime()) / 86_400_000);
}

export function deadlineLabel(dateOnly: string): string {
  const days = daysUntil(dateOnly);
  if (days === null) return "Set a date";
  if (days === 0) return "Due today";
  if (days > 0) return `${days}d left`;
  return `${Math.abs(days)}d overdue`;
}

export function formatDayHeading(date = new Date()): string {
  return dayHeadingFormat.format(date);
}

export function formatTargetDate(dateOnly: string): string {
  const date = parseDateOnly(dateOnly);
  return date ? targetDateFormat.format(date) : "No date set";
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return monthDayFormat.format(date);
}

export function isSameLocalDay(iso: string, reference = new Date()): boolean {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return false;
  return (
    date.getFullYear() === reference.getFullYear() &&
    date.getMonth() === reference.getMonth() &&
    date.getDate() === reference.getDate()
  );
}

export function isToday(iso: string): boolean {
  return isSameLocalDay(iso, new Date());
}

export function isThisWeek(iso: string): boolean {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return false;
  const start = startOfWeek();
  const end = endOfWeek();
  return date >= start && date < end;
}

export function formatSessionWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const today = startOfDay();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  ) {
    return `Today ${timeFormat.format(date)}`;
  }
  if (
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate()
  ) {
    return `Yesterday ${timeFormat.format(date)}`;
  }
  return `${monthDayFormat.format(date)}, ${timeFormat.format(date)}`;
}
