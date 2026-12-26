// Texts to copy, and what changes in them.
import { el } from "./dom.js";
import { t } from "./i18n.js";

export const link = (text, href, { isMain = false } = {}) =>
  el("a", {
    className: "button" + (isMain ? " main" : ""),
    href,
    target: "_blank",
    rel: "noopener",
    textContent: text,
  });

// It fails if the browser does not let the page copy, or has no clipboard.
const writeClipboard = async (text) => navigator.clipboard.writeText(text);

// A button that copies a text, and says next to it if it could. With an address, the same click opens it.
export function copyButton(text, name, href) {
  const answer = el("p", { className: "answer", role: "status" });
  const button = href
    ? link(t.copyEdit, href, { isMain: true })
    : el("button", { type: "button", textContent: t.copy, ariaLabel: `${t.copy}: ${name}` });
  button.addEventListener("click", async () => {
    const isCopied = await writeClipboard(text).then(
      () => true,
      () => false,
    );
    answer.textContent = isCopied ? `${t.copied}: ${name}` : t.blocked;
    answer.classList.toggle("works", isCopied);
  });
  return { button, answer };
}

export const buttonRow = (...buttons) => el("div", { className: "buttons" }, ...buttons);

const region = (name) => ({ tabIndex: 0, role: "region", ariaLabel: name });

export const code = (text, name) => el("pre", { ...region(name), textContent: text });

// The lines that change, as { removed } or { added }.
export function difference(lines, name) {
  // Colours are not enough: the words are for people who cannot see them.
  const draw = (tag, words, line) =>
    el(tag, {}, el("span", { className: "hidden", textContent: words }), line.trim());
  const drawn = lines.map(({ removed, added }) =>
    added === undefined ? draw("del", t.removed, removed) : draw("ins", t.added, added),
  );
  return el("pre", { className: "diff", ...region(`${t.changes}: ${name}`) }, ...drawn);
}
