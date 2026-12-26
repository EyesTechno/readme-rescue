// Our own icons, drawn with lines on a square of 16.
import { round } from "./numbers.js";

const ICONS = {
  star: '<path d="M8 1.6l1.9 4.1 4.5.5-3.3 3.1.9 4.4L8 11.5l-4 2.2.9-4.4L1.6 6.2l4.5-.5z"/>',
  commit: '<circle cx="8" cy="8" r="3"/><path d="M1 8h4M11 8h4"/>',
  pullRequest:
    '<circle cx="4" cy="3.5" r="2"/><circle cx="4" cy="12.5" r="2"/><circle cx="12" cy="12.5" r="2"/>' +
    '<path d="M4 5.5v5M12 10.5V6q0-2.5-2.5-2.5H8"/>',
  merge:
    '<circle cx="4" cy="3.5" r="2"/><circle cx="4" cy="12.5" r="2"/><circle cx="12" cy="8" r="2"/>' +
    '<path d="M4 5.5v5M4 5.5Q5 8 10 8"/>',
  review: '<path d="M2 3h12v8H7l-3 3v-3H2zM5 7l2 2 4-4"/>',
  issue: '<circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="1"/>',
  discussion: '<path d="M2 2.5h9v6H6l-2 2v-2H2zM13 6h1v6h-1v2l-2-2H8"/>',
  repository: '<rect x="2.5" y="2" width="11" height="12" rx="1.5"/><path d="M5.5 2v12M8 5h3"/>',
  book: '<path d="M3 12.5V3.5Q3 2 4.5 2H13v12H4.5Q3 14 3 12.5T4.5 11H13M6 5h4"/>',
  fork:
    '<circle cx="4" cy="3.5" r="2"/><circle cx="12" cy="3.5" r="2"/><circle cx="8" cy="12.5" r="2"/>' +
    '<path d="M4 5.5Q4 8 8 8t4-2.5M8 8v2.5"/>',
};

// With the colour of the role "icon". Its top left corner is at "x" and "y".
export function icon(name, x, y, size) {
  const scale = size ? ` scale(${size / 16})` : "";
  const place = `transform="translate(${round(x)} ${round(y)})${scale}"`;
  return `<g class="icon-line" fill="none" stroke-width="1.5" ${place}>${ICONS[name]}</g>`;
}
