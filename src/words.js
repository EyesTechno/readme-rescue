// The texts of the cards in the language of the option "locale". The English text is the key.
import { format } from "./days.js";
import { full, possessive } from "./svg.js";
import es from "./languages/es.js";
import pt from "./languages/pt.js";

export const languages = { es, pt };
const code = (locale) => (locale ?? "").toLowerCase().split(/[-_]/)[0];

// "es-MX" and "pt_BR" are read as "es" and "pt".
export const speaks = (locale) => code(locale) === "en" || Object.hasOwn(languages, code(locale));

export function words(locale) {
  const lang = Object.hasOwn(languages, code(locale)) ? code(locale) : null, own = languages[lang];
  const t = (key, values = {}) => (own ? own.words[key] : key.replace("{name}'s", () => possessive(values.name))).replace(/\{(\w+)\}/g, (all, name) => values[name]);
  return Object.assign(t, {
    lang,
    full: (value) => (own ? value.toLocaleString(lang) : full(value)),
    // "12.3k" and "24.8%" have a comma in these languages.
    point: (text) => (own ? text.replace(".", ",") : text),
    date: (date, pattern, last) => format(date, pattern || own?.date || "M j[, Y]", last, own?.months),
  });
}
