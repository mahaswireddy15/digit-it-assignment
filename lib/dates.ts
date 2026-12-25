// Dates are entered and shown in Indian time, whatever the server's own time zone is.
const format = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});
export const formatDate = (date: Date) => format.format(date);

/** Value for a datetime-local input. */
export const toInputDate = (date: Date) =>
  new Date(date.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 16);

/** Reads a datetime-local input, or returns null when it is not a real date. */
export function fromInputDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00+05:30`);
  return Number.isNaN(date.getTime()) ? null : date;
}
