// Chooses the colours of a card, so that its texts can always be read.
import { behind, color, contrast, legible } from "./color.js";

// Without a theme, a card follows the light or dark mode of who looks at it.
const LIGHT = {
  background: "ffffff",
  border: "d0d7de",
  title: "0a5bc4",
  text: "25303c",
  muted: "57636f",
  accent: "b3541e",
  ring: "0a7f6f",
};
const DARK = {
  background: "0f1620",
  border: "323e4c",
  title: "79b8ff",
  text: "dce5ee",
  muted: "9aa8b6",
  accent: "ffab6b",
  ring: "4fd1bd",
};

const WHITE = [255, 255, 255];
const TRANSPARENT = "0000";
// The contrast that WCAG asks for, in texts and in drawings.
const TEXT_CONTRAST = 4.5;
const DRAWING_CONTRAST = 3;

// "35,4158d0,c850c0" is a gradient: the angle and its colours. Some people write a colour in the place of the angle.
// With "isAngleOptional" the gradient is not turned then, and that colour is not shown. Without it, it is no gradient.
export function background(text, { isAngleOptional = false } = {}) {
  const [first, ...stops] = (text ?? "").split(",");
  const isAngle = /^-?\d+(\.\d+)?$/.test(first);
  const isFirstRight = isAngle || (isAngleOptional && color(first));
  const isGradient = stops.length > 1 && isFirstRight && stops.every(color);
  if (isGradient) return { angle: isAngle ? Number(first) % 360 : 0, stops: stops.map(color) };
  const single = color(text);
  return single && { stops: [single] };
}

// A theme is a line of colours, in the order of "roles". Undefined if there is none with that name.
function readTheme({ themes, roles }, name = "") {
  const key = name.toLowerCase();
  // "constructor" is in every object, but it is not a theme.
  if (!Object.hasOwn(themes, key)) return undefined;
  const values = themes[key].split(" ");
  return Object.fromEntries(roles.map((role, i) => [role, values[i]]));
}

const isDark = ({ stops }) => behind(stops).every((one) => contrast(WHITE, one) >= TEXT_CONTRAST);

// The usual colour of a role: a name of the ones above, or a pair for light and dark.
function usualColor(usual, mode) {
  if (!Array.isArray(usual)) return mode[usual];
  return mode === DARK ? usual[1] : usual[0];
}

// The colours of a card: one set, or one for light and one for dark. "roles" says, for each colour:
// - "option" is the option that changes it, and "theme" its name in the themes, if it is another one
// - "usual" is the colour without option or theme
// - "text" is true for the ones of a text
// - "isAngleOptional" is only for the background, as said above
export function palette(options, { themes, roles, clear = false }) {
  const theme = readTheme(themes, options.theme);
  const chosen = background(clear ? TRANSPARENT : options[roles.background.option], roles.background);
  const fixed = chosen || (theme && background(theme.background));

  const setFor = (mode) => {
    const back = fixed || background(mode.background);
    const below = behind(back.stops);
    const set = { background: back };
    for (const [role, { option, theme: name = role, usual = role, text }] of Object.entries(roles)) {
      if (role === "background") continue;
      const wanted = color(options[option]) || color(theme?.[name]) || color(usualColor(usual, mode));
      // Who makes something transparent wants it hidden.
      const isAsWanted = role === "border" || wanted[3] === 0;
      set[role] = isAsWanted ? wanted : legible(wanted, below, text ? TEXT_CONTRAST : DRAWING_CONTRAST);
    }
    return set;
  };

  if (!fixed) return [setFor(LIGHT), setFor(DARK)];
  return [setFor(isDark(fixed) ? DARK : LIGHT)];
}
