// The texts of the cards in the language of the option "locale". The English text is the key.
import { format } from "./days.js";
import es from "./languages/es.js";
import pt from "./languages/pt.js";
import { full } from "./numbers.js";

export const languages = { es, pt };

const ENGLISH_DATE = "M j[, Y]";

export const owner = (user) => user.name?.trim() || user.login;
export const possessive = (name) => name + (/s$/i.test(name) ? "'" : "'s");

// "es-MX" and "pt_BR" are read as "es" and "pt".
const codeOf = (locale) => (locale ?? "").toLowerCase().split(/[-_]/)[0];
const isTranslated = (code) => Object.hasOwn(languages, code);
export const speaks = (locale) => codeOf(locale) === "en" || isTranslated(codeOf(locale));

// Returns the function that translates, with the ones that write numbers and dates. English has no "lang".
export function words(locale) {
  const code = codeOf(locale);
  const lang = isTranslated(code) ? code : null;
  const language = languages[lang];

  const t = (key, values = {}) => {
    const words = language ? language.words[key] : key.replace("{name}'s", () => possessive(values.name));
    return words.replace(/\{(\w+)\}/g, (all, name) => values[name]);
  };
  return Object.assign(t, {
    lang,
    full: (value) => (language ? value.toLocaleString(lang) : full(value)),
    // "12.3k" and "24.8%" have a comma in these languages.
    point: (text) => (language ? text.replace(".", ",") : text),
    date: (date, pattern, last) =>
      format(date, pattern || language?.date || ENGLISH_DATE, last, language?.months),
  });
}
