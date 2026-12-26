// Texts of the page. To add a language, copy "texts/en.js", translate it and add it here.
import en from "./texts/en.js";
import es from "./texts/es.js";
import fr from "./texts/fr.js";
import it from "./texts/it.js";
import pt from "./texts/pt.js";

export const TEXTS = { en, es, fr, it, pt };
export const NAMES = { en: "English", es: "Español", fr: "Français", it: "Italiano", pt: "Português" };

const KEY = "readme-rescue-lang";

// Null if nothing was chosen, or if the browser blocks its storage.
function chosenLanguage() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function pickLanguage() {
  const chosen = chosenLanguage();
  if (TEXTS[chosen]) return chosen;
  const codes = (globalThis.navigator?.languages || []).map((language) => language.slice(0, 2));
  return codes.find((code) => TEXTS[code]) || "en";
}

export const lang = pickLanguage();
export const t = TEXTS[lang];

export function setLang(code) {
  try {
    localStorage.setItem(KEY, code);
  } catch {
    // Blocked storage: the page starts again in the same language.
  }
  location.reload();
}
