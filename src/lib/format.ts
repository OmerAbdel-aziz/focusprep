const numberFormat = new Intl.NumberFormat("en-US");

export function formatMinutes(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe < 60) return `${safe}m`;
  const hours = Math.floor(safe / 60);
  const rest = safe % 60;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

export function formatHoursValue(minutes: number): string {
  const hours = Math.max(0, minutes) / 60;
  if (hours === 0) return "0";
  if (hours < 0.1) return "<0.1";
  const fixed = hours.toFixed(1);
  return fixed.endsWith(".0") ? fixed.slice(0, -2) : fixed;
}

export function formatHourShort(minutes: number): string {
  return `${formatHoursValue(minutes)}h`;
}

export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${String(minutes).padStart(2, "0")}:${ss}`;
}

export function formatCount(value: number): string {
  return numberFormat.format(value);
}

export function pluralize(
  count: number,
  singular: string,
  plural = `${singular}s`,
): string {
  return `${formatCount(count)} ${count === 1 ? singular : plural}`;
}

export function formatGoal(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
