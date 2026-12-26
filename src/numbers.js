// Writes numbers as the cards show them.

// Up to two decimals, so the same numbers always give the same file.
export const round = (value) => Math.round(value * 100) / 100;

export const full = (value) => value.toLocaleString("en-US");

const SHORT_UNITS = [
  { size: 1e6, letter: "M" },
  { size: 1e3, letter: "k" },
];

// 1234 is 1.2k. It never rounds up to a number that was not reached. "digits" are those after the point, always.
export function short(value, digits) {
  const unit = SHORT_UNITS.find(({ size }) => value >= size);
  if (!unit) return String(value);
  const times = 10 ** (digits ?? 1);
  const cut = Math.floor((value * times) / unit.size) / times;
  return (digits === undefined ? cut : cut.toFixed(digits)) + unit.letter;
}

const BYTE_UNITS = ["B", "KB", "MB", "GB", "TB"];

// 1536 is 1.5 KB, with 1024 bytes in each KB.
export function bytes(value) {
  const step = Math.min(BYTE_UNITS.length - 1, Math.max(0, Math.floor(Math.log2(value) / 10)));
  if (!step) return `${value} B`;
  const cut = Math.floor((value * 10) / 1024 ** step) / 10;
  return `${cut.toFixed(1)} ${BYTE_UNITS[step]}`;
}
