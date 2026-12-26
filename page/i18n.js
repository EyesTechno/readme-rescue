// Texts of the page. To add a language, copy "en", translate it and add it to TEXTS.
const en = {
  lead: "Find the broken cards on a GitHub profile and get the same README back with working ones.",
  user: "GitHub username", go: "Check the profile", language: "Language",
  intro: "The new cards are pictures in your own repository, drawn once a day by one GitHub Action. No login, no personal token, and no other server that can go away.",
  checking: "Reading the README…", loading: (done, all) => `Checking the images: ${done} of ${all}`,
  invalid: "Type a valid GitHub username.", missing: "There is no profile README for that user. It lives in a public repository with the same name as the user.",
  offline: "Could not reach GitHub. Check your connection.", limit: (time) => `GitHub's request limit was reached. Try again ${time ? `at ${time}` : "later"}.`,
  failed: "GitHub returned an error. Try again later.", encoding: "The README is not saved as UTF-8, so it cannot be changed safely.",
  none: (user) => `${user} has no cards that this page knows, so there is nothing to repair.`,
  fine: (user, n) => `All good: ${n === 1 ? "the only known card" : `the ${n} known cards`} on ${user}'s profile can be seen.`,
  found: (user, broken, all) => `${broken} of ${all} known card${all === 1 ? "" : "s"} on ${user}'s profile ${broken === 1 ? "is" : "are"} broken.`,
  states: { broken: "Broken", works: "Works", unsure: "No answer" },
  kept: { works: "It stays as it is.", unsure: "It took too long to answer, so it stays as it is. Check again later." },
  before: "Before", after: "After", nothing: "Visitors see no picture here.", sample: "Example numbers. The action draws the real ones.", alt: (name) => `${name}, with example numbers`,
  ignored: (names) => `Not used by the new card: ${names}.`, other: (user) => `This card shows the numbers of ${user}, and it still will. If that is not you, change the name in the workflow.`,
  layout: (name) => `The layout "${name}" is not available, so it is drawn as a list.`,
  others: (n) => `${n} other image${n === 1 ? " is" : "s are"} broken too, but there is no card for ${n === 1 ? "it" : "them"} here. ${n === 1 ? "It stays as it is" : "They stay as they are"}:`,
  steps: "Repair it", yours: (user) => `Only ${user} can do this, in their own repository.`,
  already: "This README already has cards from here. Add the new lines to the workflow you have, do not replace it.",
  one: "1. Add the workflow", oneText: "Create this file in your profile repository. It draws the cards as soon as you save it, and then once a day.", create: "Create it on GitHub",
  two: "2. Wait for the pictures", twoText: "It takes a minute or two. Do not change the README before: it would have no pictures to show.", runs: "See the runs",
  look: "Are they ready?", looking: "Looking for the pictures…", ready: "The pictures are ready. Go to step 3.", notYet: "Not yet. Try again in a minute. If they do not come, the run says what went wrong.", missingSome: (names) => `Some are still missing: ${names}. If they do not come, the run says what went wrong.`,
  three: "3. Change the README", threeText: "Only the addresses of the broken cards are different. Copy it, replace the whole file and save.", edit: "Edit it on GitHub",
  copy: "Copy", copied: "Copied", blocked: "This browser blocked the button. Select the text and copy it.", download: "Download", whole: "See the whole README", changes: "What changes", workflow: "Workflow file", newReadme: "New README", removed: "Before: ", added: "After: ",
  foot: "The page only reads public data from GitHub. There is no tracking. Not affiliated with GitHub or with the projects whose cards it replaces.",
};

const es = {
  lead: "Encuentra las tarjetas rotas de un perfil de GitHub y recupera el mismo README con otras que funcionan.",
  user: "Usuario de GitHub", go: "Revisar el perfil", language: "Idioma",
  intro: "Las tarjetas nuevas son imágenes en tu propio repositorio, que una GitHub Action dibuja una vez al día. Sin iniciar sesión, sin token personal y sin otro servidor que pueda desaparecer.",
  checking: "Leyendo el README…", loading: (done, all) => `Comprobando las imágenes: ${done} de ${all}`,
  invalid: "Escribe un usuario de GitHub válido.", missing: "Ese usuario no tiene README de perfil. Está en un repositorio público que se llama igual que el usuario.",
  offline: "No se pudo conectar con GitHub. Revisa tu conexión.", limit: (time) => `Se alcanzó el límite de peticiones de GitHub. Prueba otra vez ${time ? `a las ${time}` : "más tarde"}.`,
  failed: "GitHub devolvió un error. Prueba más tarde.", encoding: "El README no está guardado como UTF-8, así que no se puede cambiar sin riesgo.",
  none: (user) => `${user} no tiene tarjetas que esta página conozca, así que no hay nada que reparar.`,
  fine: (user, n) => `Todo bien: ${n === 1 ? "la única tarjeta conocida" : `las ${n} tarjetas conocidas`} del perfil de ${user} se ${n === 1 ? "ve" : "ven"}.`,
  found: (user, broken, all) => `${broken} de ${all} ${all === 1 ? "tarjeta conocida" : "tarjetas conocidas"} del perfil de ${user} ${broken === 1 ? "está rota" : "están rotas"}.`,
  states: { broken: "Rota", works: "Funciona", unsure: "Sin respuesta" },
  kept: { works: "Se queda como está.", unsure: "Tardó demasiado en responder, así que se queda como está. Prueba más tarde." },
  before: "Antes", after: "Después", nothing: "Quien visita el perfil no ve nada aquí.", sample: "Números de ejemplo. La acción dibuja los de verdad.", alt: (name) => `${name}, con números de ejemplo`,
  ignored: (names) => `La tarjeta nueva no usa: ${names}.`, other: (user) => `Esta tarjeta muestra los números de ${user}, y así seguirá. Si no es tu usuario, cambia el nombre en el workflow.`,
  layout: (name) => `El diseño "${name}" no está disponible, así que se dibuja como una lista.`,
  others: (n) => `${n === 1 ? "Hay otra imagen rota, pero aquí no hay tarjeta para ella. Se queda como está" : `Hay otras ${n} imágenes rotas, pero aquí no hay tarjeta para ellas. Se quedan como están`}:`,
  steps: "Cómo repararlo", yours: (user) => `Solo ${user} puede hacerlo, en su propio repositorio.`,
  already: "Este README ya tiene tarjetas de aquí. Añade las líneas nuevas al workflow que ya tienes, no lo sustituyas.",
  one: "1. Añade el workflow", oneText: "Crea este archivo en el repositorio de tu perfil. Dibuja las tarjetas al guardarlo y después una vez al día.", create: "Crearlo en GitHub",
  two: "2. Espera a las imágenes", twoText: "Tarda uno o dos minutos. No cambies el README antes: no tendría imágenes que mostrar.", runs: "Ver las ejecuciones",
  look: "¿Ya están?", looking: "Buscando las imágenes…", ready: "Las imágenes ya están. Sigue con el paso 3.", notYet: "Todavía no. Prueba otra vez en un minuto. Si no llegan, la ejecución dice qué ha fallado.", missingSome: (names) => `Todavía faltan algunas: ${names}. Si no llegan, la ejecución dice qué ha fallado.`,
  three: "3. Cambia el README", threeText: "Solo cambian las direcciones de las tarjetas rotas. Cópialo, sustituye el archivo entero y guarda.", edit: "Editarlo en GitHub",
  copy: "Copiar", copied: "Copiado", blocked: "El navegador bloqueó el botón. Selecciona el texto y cópialo.", download: "Descargar", whole: "Ver el README entero", changes: "Qué cambia", workflow: "Archivo del workflow", newReadme: "README nuevo", removed: "Antes: ", added: "Después: ",
  foot: "La página solo lee datos públicos de GitHub. No hay rastreo. Sin relación con GitHub ni con los proyectos cuyas tarjetas sustituye.",
};

export const TEXTS = { en, es };
export const NAMES = { en: "English", es: "Español" };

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
