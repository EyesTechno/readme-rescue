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
  ignored: (names) => `Not used by the new card: ${names}.`, other: (user) => `This card is about ${user}.`, useOwn: (user) => `Show the numbers of ${user} instead`,
  jump: (n) => `Repair ${n === 1 ? "it" : "them"} in 3 steps`,
  layout: (name) => `The layout "${name}" is not available, so it is drawn as a list.`,
  others: (n) => `${n} other image${n === 1 ? " is" : "s are"} broken too, but there is no card for ${n === 1 ? "it" : "them"} here.`,
  othersText: "They stay as they are, unless you choose to remove them. Some can be down only for a while.", remove: "Remove it from the README",
  steps: "Repair it", yours: (user) => `Only ${user} can do this, in their own repository.`,
  repaired: (user) => `All good: the cards on ${user}'s profile come from their own repository.`, unfinished: (user) => `The README of ${user} is changed, but some pictures are not there.`,
  own: (n) => (n === 1 ? "1 card from here is already in this README, and its picture is there." : `${n} cards from here are already in this README, and their pictures are there.`),
  ownMissing: (names) => `The README shows these pictures, but the workflow has not saved them: ${names}. The run says what went wrong.`,
  addText: "You already have this workflow. The button copies the new one and opens yours: select everything there, paste and press \"Commit changes\". Only this changes:", nothingNew: "The workflow in your repository already has these cards, so there is nothing to do here.",
  byHand: "There is already a file with this name, and it is not as this page writes it. Add these lines to its list of cards:", lines: "New lines", wholeWorkflow: "See the whole workflow",
  one: "1. Add the workflow", oneText: "The button opens GitHub with this file already written: press \"Commit changes\". It draws the cards then, and once a day after that.", create: "Create it on GitHub",
  two: "2. Wait for the pictures", twoText: "It takes a minute or two. Do not change the README before: it would have no pictures to show.", runs: "See the runs",
  look: "Are they ready?", looking: "Looking for the pictures…", ready: "The pictures are ready. Go to step 3.", notYet: "Not yet. Try again in a minute. If they do not come, the run says what went wrong.", missingSome: (names) => `Some are still missing: ${names}. If they do not come, the run says what went wrong.`,
  change: "Change the README", threeRemove: "The addresses of the broken cards change, and the images you chose are removed. The button copies the new README and opens yours: select everything there, paste and press \"Commit changes\".", removeText: "Only the images you chose are removed. The button copies the new README and opens yours: select everything there, paste and press \"Commit changes\".", threeText: "Only the addresses of the broken cards change. The button copies the new README and opens yours: select everything there, paste and press \"Commit changes\".", copyEdit: "Copy and open GitHub",
  quick: "Quicker, with the original design: change only the address",
  quickText: "These cards also work on other servers, with the same options. You change the README and that is all: no workflow. But they are still someone else's servers, and if they stop, your cards break again. The button copies the new README and opens yours: select everything there, paste and press \"Commit changes\".",
  quickReadme: "New README, only with other addresses",
  quickLeft: (n) => (n === 1 ? "1 broken card has no other server, so it stays broken this way." : `${n} broken cards have no other server, so they stay broken this way.`),
  copy: "Copy", copied: "Copied", blocked: "This browser did not let the page copy. Open the whole text above, select it and copy it.", download: "Download", whole: "See the whole README", changes: "What changes", workflow: "Workflow file", newReadme: "New README", removed: "Before: ", added: "After: ",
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
  ignored: (names) => `La tarjeta nueva no usa: ${names}.`, other: (user) => `Esta tarjeta es de ${user}.`, useOwn: (user) => `Mostrar los números de ${user}`,
  jump: (n) => `${n === 1 ? "Repararla" : "Repararlas"} en 3 pasos`,
  layout: (name) => `El diseño "${name}" no está disponible, así que se dibuja como una lista.`,
  others: (n) => `${n === 1 ? "Hay otra imagen rota, pero aquí no hay tarjeta para ella." : `Hay otras ${n} imágenes rotas, pero aquí no hay tarjeta para ellas.`}`,
  othersText: "Se quedan como están, salvo que elijas quitarlas. Alguna puede fallar solo durante un rato.", remove: "Quitarla del README",
  steps: "Cómo repararlo", yours: (user) => `Solo ${user} puede hacerlo, en su propio repositorio.`,
  repaired: (user) => `Todo bien: las tarjetas del perfil de ${user} salen de su propio repositorio.`, unfinished: (user) => `El README de ${user} ya está cambiado, pero faltan imágenes.`,
  own: (n) => (n === 1 ? "Este README ya tiene 1 tarjeta de aquí, y su imagen está en su sitio." : `Este README ya tiene ${n} tarjetas de aquí, y sus imágenes están en su sitio.`),
  ownMissing: (names) => `El README muestra estas imágenes, pero el workflow no las ha guardado: ${names}. La ejecución dice qué ha fallado.`,
  addText: "Ya tienes este workflow. El botón copia el nuevo y abre el tuyo: selecciónalo todo, pega y pulsa \"Commit changes\". Solo cambia esto:", nothingNew: "El workflow de tu repositorio ya tiene estas tarjetas, así que aquí no hay nada que hacer.",
  byHand: "Ya hay un archivo con este nombre, y no es como lo escribe esta página. Añade estas líneas a su lista de tarjetas:", lines: "Líneas nuevas", wholeWorkflow: "Ver el workflow entero",
  one: "1. Añade el workflow", oneText: "El botón abre GitHub con este archivo ya escrito: pulsa \"Commit changes\". Dibuja las tarjetas en ese momento y después una vez al día.", create: "Crearlo en GitHub",
  two: "2. Espera a las imágenes", twoText: "Tarda uno o dos minutos. No cambies el README antes: no tendría imágenes que mostrar.", runs: "Ver las ejecuciones",
  look: "¿Ya están?", looking: "Buscando las imágenes…", ready: "Las imágenes ya están. Sigue con el paso 3.", notYet: "Todavía no. Prueba otra vez en un minuto. Si no llegan, la ejecución dice qué ha fallado.", missingSome: (names) => `Todavía faltan algunas: ${names}. Si no llegan, la ejecución dice qué ha fallado.`,
  change: "Cambia el README", threeRemove: "Cambian las direcciones de las tarjetas rotas y se quitan las imágenes que has elegido. El botón copia el README nuevo y abre el tuyo: selecciónalo todo, pega y pulsa \"Commit changes\".", removeText: "Solo se quitan las imágenes que has elegido. El botón copia el README nuevo y abre el tuyo: selecciónalo todo, pega y pulsa \"Commit changes\".", threeText: "Solo cambian las direcciones de las tarjetas rotas. El botón copia el README nuevo y abre el tuyo: selecciónalo todo, pega y pulsa \"Commit changes\".", copyEdit: "Copiar y abrir GitHub",
  quick: "Más rápido y con el diseño original: cambiar solo la dirección",
  quickText: "Estas tarjetas también funcionan en otros servidores, con las mismas opciones. Cambias el README y ya está: sin workflow. Pero siguen siendo servidores de otras personas, y si paran, tus tarjetas se romperán otra vez. El botón copia el README nuevo y abre el tuyo: selecciónalo todo, pega y pulsa \"Commit changes\".",
  quickReadme: "README nuevo, solo con otras direcciones",
  quickLeft: (n) => (n === 1 ? "1 tarjeta rota no tiene otro servidor, así que de este modo sigue rota." : `${n} tarjetas rotas no tienen otro servidor, así que de este modo siguen rotas.`),
  copy: "Copiar", copied: "Copiado", blocked: "El navegador no dejó copiar. Abre el texto entero de arriba, selecciónalo y cópialo.", download: "Descargar", whole: "Ver el README entero", changes: "Qué cambia", workflow: "Archivo del workflow", newReadme: "README nuevo", removed: "Antes: ", added: "Después: ",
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
