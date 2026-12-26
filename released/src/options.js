// Reads the options of a card. They are all texts, as they come from an address.
export const yes = (value) => /^(true|1|yes)$/i.test(value ?? "");
export const no = (value) => /^(false|0|no)$/i.test(value ?? "");

export const list = (value) =>
  (value ?? "")
    .split(",")
    .map((one) => one.trim())
    .filter(Boolean);

// "usual" is for a text that is not a number.
export function number(value, usual, low, high) {
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) ? Math.min(high, Math.max(low, parsed)) : usual;
}
