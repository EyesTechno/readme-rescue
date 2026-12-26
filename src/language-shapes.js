// Draws languages with their own colours: dots, bars and the strip with all of them.
// Each language has "color", "share" (its percentage) and "isFaint", as "withColor" gives them.
import { behind, color, contrast, hex } from "./color.js";
import { round } from "./numbers.js";

const GREY = "858585";
const BAR_HEIGHT = 8;
const FAINT_CONTRAST = 1.3;
const line = (opacity) => `class="text-line" stroke-opacity="${opacity}"`;

// Returns a function that adds its colour to a language. "colorOf" gives the text of the colour, if there is one.
export function withColor(colorOf, sets) {
  const backgrounds = sets.flatMap((set) => behind(set.background.stops));
  return (language) => {
    const own = color(colorOf(language)) || color(GREY);
    return { ...language, color: own, isFaint: backgrounds.some((back) => contrast(own, back) < FAINT_CONTRAST) };
  };
}

// A colour that is almost the one behind it gets a thin line around, or nobody would see it.
export const fill = (language) => `fill="${hex(language.color)}"` + (language.isFaint ? ` ${line(".55")}` : "");

export const dot = (language, x, y) => `<circle cx="${round(x)}" cy="${round(y)}" r="5" ${fill(language)}/>`;

// How much of the whole a language is, over a line as long as the whole.
export function shareBar(language, { x, y, width }) {
  const place = (long) => `x="${round(x)}" y="${y}" width="${round(long)}" height="${BAR_HEIGHT}" rx="4"`;
  // Never shorter than its round ends.
  const long = Math.max(BAR_HEIGHT, (width * language.share) / 100);
  return `<rect class="text" opacity=".15" ${place(width)}/><rect ${place(long)} ${fill(language)}/>`;
}

const stripPlace = ({ x, y, width }) => `x="${x}" y="${y}" width="${width}" height="${BAR_HEIGHT}" rx="4"`;

// All the languages in one bar, each as long as its share.
export function strip(languages, place) {
  let end = place.x;
  const parts = languages.map((language) => {
    const start = end;
    end += (place.width * language.share) / 100;
    const size = `width="${round(end - start)}" height="${BAR_HEIGHT}"`;
    return `<rect x="${round(start)}" y="${place.y}" ${size} fill="${hex(language.color)}"/>`;
  });
  const shape = `<clipPath id="bar"><rect ${stripPlace(place)}/></clipPath>`;
  return `${shape}<g clip-path="url(#bar)">${parts.join("")}</g>`;
}
export const stripEdge = (place, opacity) => `<rect ${line(opacity)} fill="none" ${stripPlace(place)}/>`;
