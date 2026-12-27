// What the cards with the design of github-readme-stats share.
import { number, yes } from "./options.js";
import { heading } from "./svg.js";

// Their colours, for the palette. Not all of them have icons.
export const roles = {
  background: { option: "bg_color", isAngleOptional: true },
  border: { option: "border_color" },
  title: { option: "title_color", text: true },
  text: { option: "text_color", text: true },
};
export const iconRole = { icon: { option: "icon_color", usual: "accent" } };

// The space at the left and at the right.
export const MARGIN = 25;

export const hasTitle = (options) => !yes(options.hide_title);
export const titleLine = (title, wide) => heading(title, MARGIN, 35, wide - 2 * MARGIN);

export const boxOptions = (options) => ({
  border: !yes(options.hide_border),
  radius: number(options.border_radius, 6, 0, 50),
});
