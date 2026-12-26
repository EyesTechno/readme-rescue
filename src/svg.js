// What every card shares: its frame, its colours and its texts.
import { behind, color, contrast, hex, legible } from "./color.js";

export const MARK = "Drawn by readme-rescue: https://github.com/EyesTechno/readme-rescue";
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

// Control characters are not valid in XML, not even escaped.
export const escape = (text) => String(text).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, "").replace(/[&<>"']/g, (one) => `&#${one.charCodeAt(0)};`);

export const yes = (value) => /^(true|1|yes)$/i.test(value ?? "");
export const no = (value) => /^(false|0|no)$/i.test(value ?? "");
export const list = (value) => (value ?? "").split(",").map((one) => one.trim()).filter(Boolean);
export function number(value, usual, low, high) {
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) ? Math.min(high, Math.max(low, parsed)) : usual;
}
// Up to two decimals, so the same numbers always give the same file.
export const round = (value) => Math.round(value * 100) / 100;

export const full = (value) => value.toLocaleString("en-US");
// 1234 is 1.2k. It never rounds up to a number that was not reached. "digits" are those after the point, always.
export function short(value, digits) {
  const times = 10 ** (digits ?? 1);
  for (const [size, letter] of [[1e6, "M"], [1e3, "k"]]) if (value >= size) {
    const cut = Math.floor(value * times / size) / times;
    return `${digits === undefined ? cut : cut.toFixed(digits)}${letter}`;
  }
  return String(value);
}
// 1536 is 1.5 KB, with 1024 bytes in each KB.
export function bytes(value) {
  const step = Math.min(4, Math.max(0, Math.floor(Math.log2(value) / 10)));
  return step ? `${(Math.floor(value * 10 / 1024 ** step) / 10).toFixed(1)} ${["KB", "MB", "GB", "TB"][step - 1]}` : `${value} B`;
}

// About how wide a text is. Fonts change between computers, so it leaves some room.
export function width(text, size, bold = false) {
  let total = 0;
  for (const one of String(text)) total += /[ilj.,:;'!|()[\] ]/.test(one) ? 0.3 : /[mwMW@%]/.test(one) ? 0.88 : /[A-Z]/.test(one) ? 0.67 : one.codePointAt(0) > 0x2e7f ? 1.1 : 0.54;
  return total * size * (bold ? 1.07 : 1);
}
// Cuts a text that does not fit.
export function fit(text, size, room, bold) {
  if (width(text, size, bold) <= room) return String(text);
  const letters = [...String(text)];
  while (letters.length && width(letters.join("") + "…", size, bold) > room) letters.pop();
  return letters.join("").trimEnd() + "…";
}

// "35,4158d0,c850c0" is a gradient: the angle and its colours.
export function background(text) {
  const [angle, ...stops] = (text ?? "").split(",");
  if (stops.length > 1 && /^-?\d+(\.\d+)?$/.test(angle) && stops.every(color)) return { angle: Number(angle) % 360, stops: stops.map(color) };
  const one = color(text);
  return one && { stops: [one] };
}

// Without a theme, a card follows the light or dark mode of who looks at it.
const LIGHT = { background: "ffffff", border: "d0d7de", title: "0a5bc4", text: "25303c", muted: "57636f", accent: "b3541e", ring: "0a7f6f" };
const DARK = { background: "0f1620", border: "323e4c", title: "79b8ff", text: "dce5ee", muted: "9aa8b6", accent: "ffab6b", ring: "4fd1bd" };

// The colours of a card. "roles" says, for each colour, the option that changes it, its usual colour (a name from below, or one for light and one for dark) and if it is text.
export function palette(options, { themes, roles, clear = false }) {
  const values = themes.themes[options.theme?.toLowerCase()]?.split(" "), under = options[roles.background.option];
  const theme = values && Object.fromEntries(themes.roles.map((name, i) => [name, values[i]]));
  const own = background(clear ? "0000" : under), fixed = own || (theme && background(theme.background));
  const isDark = fixed && behind(fixed.stops).every((one) => contrast([255, 255, 255], one) >= 4.5);
  const modes = fixed ? [isDark ? DARK : LIGHT] : [LIGHT, DARK];
  return modes.map((usual) => {
    const back = fixed || background(usual.background), below = behind(back.stops), set = { background: back };
    for (const [role, { option, theme: name = role, usual: fallback = role, text }] of Object.entries(roles)) {
      if (role === "background") continue;
      const wanted = color(options[option]) || color(theme?.[name]) || color(Array.isArray(fallback) ? fallback[usual === DARK ? 1 : 0] : usual[fallback]);
      // Who makes something transparent wants it hidden.
      set[role] = role === "border" || wanted[3] === 0 ? wanted : legible(wanted, below, text ? 4.5 : 3);
    }
    return set;
  });
}

const ink = (name, one) => `${name}:${hex(one)}${one[3] < 1 ? `;${name}-opacity:${round(one[3])}` : ""}`;
const paint = (set, prefix = "") => Object.entries(set).filter(([role]) => role !== "background").map(([role, one]) => `${prefix}.${role}{${ink("fill", one)}}${prefix}.${role}-line{${ink("stroke", one)}}`).join("");
const solid = ({ stops: [one] }) => ink("fill", one);

// The whole file. "body" is already SVG: the card escapes its own texts.
export function frame({ width: wide, height, title, description, sets, body, border = true, radius = 6, card = true, css = "", lang }) {
  const [first, dark] = sets, back = first.background, gradient = back.stops.length > 1;
  const stops = gradient ? `<defs><linearGradient id="back" gradientTransform="rotate(${round(back.angle)} .5 .5)">${back.stops.map((one, i) => `<stop offset="${round(i / (back.stops.length - 1))}" stop-color="${hex(one)}" stop-opacity="${round(one[3])}"/>`).join("")}</linearGradient></defs>` : "";
  const style = `text{font-family:${FONT}}.back{${gradient ? "fill:url(#back)" : solid(back)}}${paint(first)}` + (dark ? `@media(prefers-color-scheme:dark){.back{${solid(dark.background)}}${paint(dark)}}` : "") + css;
  return `<!-- ${MARK} -->
<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${height}" viewBox="0 0 ${wide} ${height}" role="img"${lang ? ` lang="${lang}"` : ""} aria-labelledby="title description">
<title id="title">${escape(title)}</title>
<desc id="description">${escape(description)}</desc>
<style>${style}</style>
${stops}${card ? `<rect class="back${border ? " border-line" : ""}" x=".5" y=".5" width="${wide - 1}" height="${height - 1}" rx="${radius}"/>\n` : ""}${body}
</svg>
`;
}

export const text = (role, x, y, size, value, { bold, anchor, also } = {}) => `<text class="${role}${also ? ` ${also}` : ""}" x="${round(x)}" y="${round(y)}" font-size="${size}"${bold ? ' font-weight="600"' : ""}${anchor ? ` text-anchor="${anchor}"` : ""}>${escape(value)}</text>`;
export function heading(value, x, y, room, size = 18) {
  let own = size;
  while (own > size * 0.7 && width(value, own, true) > room) own--;
  return text("title", x, y, own, fit(value, own, room, true), { bold: true });
}
export const owner = (user) => user.name?.trim() || user.login;
export const possessive = (name) => `${name}${/s$/i.test(name) ? "'" : "'s"}`;
