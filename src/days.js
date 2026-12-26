// Dates are texts like "2026-12-26", so they sort and compare as they are.
export const DAY = 24 * 60 * 60 * 1000;
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const move = (date, amount) => new Date(Date.parse(date) + amount * DAY).toISOString().slice(0, 10);
export const weekday = (date) => new Date(date).getUTCDay();

// The last part refuses days that do not exist, such as "2026-02-30".
export const isDate = (text) =>
  /^\d{4}-\d\d-\d\d$/.test(text ?? "") && !Number.isNaN(Date.parse(text)) && move(text, 0) === text;

// An unknown time zone is read as UTC.
export function today(now, zone) {
  const parts = { year: "numeric", month: "2-digit", day: "2-digit" };
  try {
    const written = new Intl.DateTimeFormat("en", { timeZone: zone || "UTC", ...parts }).formatToParts(now);
    const { year, month, day } = Object.fromEntries(written.map(({ type, value }) => [type, value]));
    return `${year}-${month}-${day}`;
  } catch {
    return today(now);
  }
}

// The calendar in order, without the days that have not come.
// Someone ahead of us can already be in tomorrow, and that counts.
export function until(days, last) {
  const counts = new Map(days.map(({ date, count }) => [date, count]));
  const hasCome = ({ date, count }) => date <= last || (date === move(last, 1) && count > 0);
  return Array.from(counts, ([date, count]) => ({ date, count }))
    .filter(hasCome)
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}

// Formats like "M j[, Y]". What is inside the brackets is left out in the current year.
export function format(date, pattern, last, months = MONTHS) {
  const [year, month, day] = date.split("-");
  const monthName = months[month - 1];
  const parts = {
    d: day,
    j: String(Number(day)),
    m: month,
    n: String(Number(month)),
    M: monthName.slice(0, 3),
    F: monthName,
    Y: year,
    y: year.slice(2),
  };
  const isThisYear = year === last.slice(0, 4);
  return pattern
    .replace(/\[([^\]]*)\]/g, isThisYear ? "" : "$1")
    .replace(/[djmnMFYy]/g, (letter) => parts[letter])
    .trim();
}
