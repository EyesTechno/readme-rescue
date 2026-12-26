// About how wide a text is. Fonts change between computers, so it leaves some room.
const FIRST_WIDE_LETTER = 0x2e7f; // From here on, Chinese, Japanese and Korean
const BOLD = 1.07;

// The width of a letter, for a size of 1.
function letterWidth(letter) {
  if (/[ilj.,:;'!|()[\] ]/.test(letter)) return 0.3;
  if (/[mwMW@%]/.test(letter)) return 0.88;
  if (/[A-Z]/.test(letter)) return 0.67;
  return letter.codePointAt(0) > FIRST_WIDE_LETTER ? 1.1 : 0.54;
}

export function width(text, size, bold = false) {
  let total = 0;
  for (const letter of String(text)) total += letterWidth(letter);
  return total * size * (bold ? BOLD : 1);
}

export const widest = (texts, size, bold) => texts.reduce((most, text) => Math.max(most, width(text, size, bold)), 0);

// Cuts a text that does not fit.
export function fit(text, size, room, bold) {
  if (width(text, size, bold) <= room) return String(text);
  const letters = [...String(text)];
  while (letters.length && width(letters.join("") + "…", size, bold) > room) letters.pop();
  return letters.join("").trimEnd() + "…";
}
