// Colours are [red, green, blue, opacity], with opacity from 0 to 1.
const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];
// GitHub's page, light and dark.
const PAGES = [
  [255, 255, 255, 1],
  [13, 17, 23, 1],
];
const ALMOST_SOLID = 0.95;

// "f80", "f80c", "ff8800" and "ff8800cc", with or without "#". Null for anything else.
export function color(text) {
  const [, digits] = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(text?.trim() ?? "") || [];
  if (!digits) return null;
  const long = digits.length < 5 ? digits.replace(/./g, "$&$&") : digits;
  const [red, green, blue, opacity = 255] = long.match(/../g).map((part) => parseInt(part, 16));
  return [red, green, blue, opacity / 255];
}

const twoDigits = (value) => Math.round(value).toString(16).padStart(2, "0");
export const hex = ([red, green, blue]) => "#" + [red, green, blue].map(twoDigits).join("");

// "amount" of the first colour over the second.
export const mix = (top, under, amount) => [
  ...[0, 1, 2].map((i) => top[i] * amount + under[i] * (1 - amount)),
  1,
];

// The next two are the formulas of WCAG: https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
function luminance(one) {
  const [red, green, blue] = one.slice(0, 3).map((value) => {
    const part = value / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function contrast(a, b) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

// What is behind the text. If the card lets the page show through, it can be GitHub in light or in dark.
export const behind = (backgrounds) =>
  backgrounds.flatMap((one) => {
    const opacity = one[3];
    return opacity > ALMOST_SOLID ? [one] : PAGES.map((page) => mix(one, page, opacity));
  });

// The closest colour that can be read on all the backgrounds, or the best there is.
export function legible(wanted, backgrounds, target) {
  const worst = (one) => Math.min(...backgrounds.map((under) => contrast(one, under)));
  const solid = mix(wanted, wanted, 1);
  let best = solid;
  for (let percent = 0; percent <= 100; percent++) {
    for (const end of [WHITE, BLACK]) {
      const one = mix(end, solid, percent / 100);
      if (worst(one) >= target) return one;
      if (worst(one) > worst(best)) best = one;
    }
  }
  return best;
}
