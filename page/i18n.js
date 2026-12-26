// Texts of the page. To add a language, copy "texts/en.js", translate it and add it here.
import en from "./texts/en.js";
import es from "./texts/es.js";
import fr from "./texts/fr.js";
import it from "./texts/it.js";
import pt from "./texts/pt.js";

export const TEXTS = { en, es, fr, it, pt };
export const NAMES = { en: "English", es: "Español", fr: "Français", it: "Italiano", pt: "Português" };

function preferred() {
  try { const saved = localStorage.getItem("readme-rescue-lang"); if (TEXTS[saved]) return saved; } catch { /* blocked storage */ }
  return (globalThis.navigator?.languages || []).map((one) => one.slice(0, 2)).find((one) => TEXTS[one]) || "en";
}
export const lang = preferred();
export const t = TEXTS[lang];
export function setLang(one) {
  try { localStorage.setItem("readme-rescue-lang", one); } catch { /* blocked storage */ }
  location.reload();
}
