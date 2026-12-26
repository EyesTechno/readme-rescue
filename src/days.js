// Dates are texts like "2026-12-26", so they sort and compare as they are.
const DAY = 86400000;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const move = (date, amount) => new Date(Date.parse(date) + amount * DAY).toISOString().slice(0, 10);
export const weekday = (date) => new Date(date).getUTCDay();
export const isDate = (text) => /^\d{4}-\d\d-\d\d$/.test(text ?? "") && !Number.isNaN(Date.parse(text)) && move(text, 0) === text;

export function today(now, zone) {
  try {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en", { timeZone: zone || "UTC", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now).map((part) => [part.type, part.value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  } catch { return today(now); }
}

// The calendar without the days that have not come. Someone ahead of us can already be in tomorrow, and that counts.
export const until = (days, last) => [...new Map(days.map((day) => [day.date, day.count]))].map(([date, count]) => ({ date, count })).filter(({ date, count }) => date <= last || (date === move(last, 1) && count > 0)).sort((a, b) => (a.date < b.date ? -1 : 1));

// Formats like "M j[, Y]". What is inside the brackets is left out in the current year.
export function format(date, pattern, last, months = MONTHS) {
  const [year, month, day] = date.split("-"), name = months[month - 1];
  const parts = { d: day, j: String(Number(day)), m: month, n: String(Number(month)), M: name.slice(0, 3), F: name, Y: year, y: year.slice(2) };
  return pattern.replace(/\[([^\]]*)\]/g, year === last.slice(0, 4) ? "" : "$1").replace(/[djmnMFYy]/g, (letter) => parts[letter]).trim();
}
