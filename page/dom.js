export const $ = (id) => document.getElementById(id);

// Children that are null are left out.
export function el(tag, props = {}, ...children) {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children.filter((child) => child !== null && child !== undefined));
  return element;
}

export const paragraph = (textContent, props = {}) => el("p", { ...props, textContent });
export const details = (summary, ...content) => el("details", {}, el("summary", { textContent: summary }), ...content);

export function say(text) {
  $("status").textContent = text;
}

export function download(text, name) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
  el("a", { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
