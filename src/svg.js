// Writes the file of a card: its frame, its colours and its texts.
import { hex } from "./color.js";
import { fit, width } from "./measure.js";
import { round } from "./numbers.js";

export const MARK = "Drawn by readme-rescue: https://github.com/EyesTechno/readme-rescue";
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

// Control characters and halves of a character are not valid in XML, not even escaped.
const INVALID = new RegExp(
  [
    "[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\ufffe\\uffff]",
    "[\\ud800-\\udbff](?![\\udc00-\\udfff])",
    "(?<![\\ud800-\\udbff])[\\udc00-\\udfff]",
  ].join("|"),
  "g",
);

export const escape = (text) =>
  String(text)
    .replace(INVALID, "")
    .replace(/[&<>"']/g, (letter) => `&#${letter.charCodeAt(0)};`);

// A colour in CSS. "property" is "fill" or "stroke".
const paint = (property, color) =>
  `${property}:${hex(color)}` + (color[3] < 1 ? `;${property}-opacity:${round(color[3])}` : "");

// The classes of a set of colours: "title" fills with the colour of the title, and "title-line" draws a line with it.
const classes = ({ background, ...colors }) =>
  Object.entries(colors)
    .map(([role, color]) => `.${role}{${paint("fill", color)}}.${role}-line{${paint("stroke", color)}}`)
    .join("");

const isGradient = ({ stops }) => stops.length > 1;
const backStyle = (back) => `.back{${isGradient(back) ? "fill:url(#back)" : paint("fill", back.stops[0])}}`;

function gradient({ angle, stops }) {
  const colors = stops.map((color, i) => {
    const offset = round(i / (stops.length - 1));
    return `<stop offset="${offset}" stop-color="${hex(color)}" stop-opacity="${round(color[3])}"/>`;
  });
  const turn = `gradientTransform="rotate(${round(angle)} .5 .5)"`;
  return `<defs><linearGradient id="back" ${turn}>${colors.join("")}</linearGradient></defs>`;
}

function style([set, darkSet], css) {
  const dark = darkSet
    ? `@media(prefers-color-scheme:dark){${backStyle(darkSet.background)}${classes(darkSet)}}`
    : "";
  return `text{font-family:${FONT}}${backStyle(set.background)}${classes(set)}${dark}${css}`;
}

const box = ({ width, height, border, radius }) =>
  `<rect class="back${border ? " border-line" : ""}" x=".5" y=".5" ` +
  `width="${width - 1}" height="${height - 1}" rx="${radius}"/>\n`;

// The whole file. "body" has the pieces of SVG of the card, that escapes its own texts, and "sets" its colours.
// Without "card" there is no box around, and "css" goes after the styles of every card.
export function frame({
  width,
  height,
  title,
  description,
  sets,
  body,
  border = true,
  radius = 6,
  card = true,
  css = "",
  lang,
}) {
  const back = sets[0].background;
  const size = `width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"`;
  const language = lang ? ` lang="${lang}"` : "";
  return `<!-- ${MARK} -->
<svg xmlns="http://www.w3.org/2000/svg" ${size} role="img"${language} aria-labelledby="title description">
<title id="title">${escape(title)}</title>
<desc id="description">${escape(description)}</desc>
<style>${style(sets, css)}</style>
${isGradient(back) ? gradient(back) : ""}${card ? box({ width, height, border, radius }) : ""}${body.join("\n")}
</svg>
`;
}

// "role" is the name of its colour, and "also" has other classes.
export function text(role, x, y, size, value, { bold, anchor, also } = {}) {
  const names = also ? `${role} ${also}` : role;
  const weight = bold ? ' font-weight="600"' : "";
  const align = anchor ? ` text-anchor="${anchor}"` : "";
  const place = `x="${round(x)}" y="${round(y)}"`;
  return `<text class="${names}" ${place} font-size="${size}"${weight}${align}>${escape(value)}</text>`;
}

const SMALLEST_HEADING = 0.7;

// The title of a card, smaller if it is long.
export function heading(value, x, y, room, size = 18) {
  let own = size;
  while (own > size * SMALLEST_HEADING && width(value, own, true) > room) own--;
  return text("title", x, y, own, fit(value, own, room, true), { bold: true });
}
