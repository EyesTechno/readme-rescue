// What the services of github-readme-stats share.
import { yes } from "./options.js";

// Also its successor github-stats-extended and the copies people run under similar names.
export const isReadmeStats = (url) =>
  /(^|[.-])(github-readme-stats|github-stats-extended|github-stats-alpha)([.-]|$)/.test(url.hostname);

// When they cannot draw a card, they give a picture that says "Something went wrong!". It has one of these sizes, from
// the old versions and the new ones, and a page cannot read more than the size of a picture.
const ERROR_WIDTHS = [495, 576.5];
const ERROR_HEIGHT = 120;
// Browsers round the size.
const isAbout = (one, other) => Math.abs(one - other) <= 0.5;
export const isErrorSize = (width, height) =>
  isAbout(height, ERROR_HEIGHT) && ERROR_WIDTHS.some((one) => isAbout(width, one));

// Only stats without the rank can be as short as the error.
export const canBeError = ({ url, options }) => isReadmeStats(new URL(url)) && !yes(options.hide_rank);
