// Colours are [red, green, blue, opacity], with opacity from 0 to 1.
const PAGES = [[255, 255, 255, 1], [13, 17, 23, 1]]; // GitHub's page, light and dark

export function color(text) {
  let hex = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(text?.trim() ?? "")?.[1];
  if (!hex) return null;
  if (hex.length < 5) hex = [...hex].map((digit) => digit + digit).join("");
  const [red, green, blue, opacity = 255] = hex.match(/../g).map((part) => parseInt(part, 16));
  return [red, green, blue, opacity / 255];
}

export const hex = ([red, green, blue]) => "#" + [red, green, blue].map((value) => Math.round(value).toString(16).padStart(2, "0")).join("");

// "amount" of the first colour over the second.
export const mix = (top, under, amount) => [0, 1, 2].map((i) => top[i] * amount + under[i] * (1 - amount)).concat(1);

const luminance = (one) => {
  const [red, green, blue] = one.slice(0, 3).map((value) => (value /= 255) <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};
export function contrast(a, b) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

// What is behind the text. If the card lets the page show through, it can be GitHub in light or in dark.
export const behind = (backgrounds) => backgrounds.flatMap((one) => (one[3] > 0.95 ? [one] : PAGES.map((page) => mix(one, page, one[3]))));

// The closest colour that can be read on all the backgrounds, or the best there is.
export function legible(wanted, backgrounds, target) {
  const worst = (one) => Math.min(...backgrounds.map((under) => contrast(one, under)));
  const solid = mix(wanted, wanted, 1);
  let best = solid;
  for (let step = 0; step <= 100; step++) {
    for (const end of [[255, 255, 255], [0, 0, 0]]) {
      const one = mix(end, solid, step / 100);
      if (worst(one) >= target) return one;
      if (worst(one) > worst(best)) best = one;
    }
  }
  return best;
}
