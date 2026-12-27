export default {
  lead: "Encuentra las tarjetas rotas de un perfil de GitHub y recupera el mismo README con otras que funcionan.",
  user: "Usuario de GitHub",
  go: "Revisar el perfil",
  language: "Idioma",
  intro:
    "Las tarjetas nuevas son imágenes en tu propio repositorio, que una GitHub Action dibuja una vez al día. Sin iniciar sesión, sin token personal y sin otro servidor que pueda desaparecer.",
  checking: "Leyendo el README…",
  loading: (done, all) => `Comprobando las imágenes: ${done} de ${all}`,
  invalid: "Escribe un usuario de GitHub válido.",
  missing: "Ese usuario no tiene README de perfil. Está en un repositorio público que se llama igual que el usuario.",
  offline: "No se pudo conectar con GitHub. Revisa tu conexión.",
  limit: (time) =>
    `Se alcanzó el límite de peticiones de GitHub. Prueba otra vez ${time ? `a las ${time}` : "más tarde"}.`,
  failed: "GitHub devolvió un error. Prueba más tarde.",
  encoding: "El README no está guardado como UTF-8, así que no se puede cambiar sin riesgo.",
  none: (user) => `${user} no tiene tarjetas que esta página conozca, así que no hay nada que reparar.`,
  fine: (user, n) =>
    `Todo bien: ${n === 1 ? "la única tarjeta conocida" : `las ${n} tarjetas conocidas`} del perfil de ${user} se ${n === 1 ? "ve" : "ven"}.`,
  found: (user, broken, all) =>
    `${broken} de ${all} ${all === 1 ? "tarjeta conocida" : "tarjetas conocidas"} del perfil de ${user} ${broken === 1 ? "está rota" : "están rotas"}.`,
  states: { broken: "Rota", works: "Funciona", unsure: "Sin respuesta" },
  kept: {
    works: "Se queda como está.",
    unsure: "Tardó demasiado en responder, así que se queda como está. Prueba más tarde.",
  },
  before: "Antes",
  after: "Después",
  nothing: "Quien visita el perfil no ve nada aquí.",
  showsError: "Quien visita el perfil ve aquí un error, no la tarjeta.",
  sample: "Números de ejemplo. La acción dibuja los de verdad.",
  alt: (name) => `${name}, con números de ejemplo`,
  ignored: (names) => `La tarjeta nueva no usa: ${names}.`,
  other: (user) => `Esta tarjeta es de ${user}.`,
  useOwn: (user) => `Mostrar los números de ${user}`,
  gone: (user, owner) =>
    `Ya no hay ningún usuario llamado ${user} en GitHub, así que esta tarjeta muestra los números de ${owner}.`,
  jump: (n) => `${n === 1 ? "Repararla" : "Repararlas"} en 3 pasos`,
  layout: (name) => `El diseño "${name}" no está disponible, así que se dibuja como una lista.`,
  others: (n) =>
    `${n === 1 ? "Hay otra imagen rota, pero aquí no hay tarjeta para ella." : `Hay otras ${n} imágenes rotas, pero aquí no hay tarjeta para ellas.`}`,
  othersText: "Se quedan como están, salvo que elijas cambiarlas. Alguna puede fallar solo durante un rato.",
  correct: "Usar la dirección donde está ahora",
  remove: "Quitarla del README",
  steps: "Cómo repararlo",
  yours: (user) => `Solo ${user} puede hacerlo, en su propio repositorio.`,
  repaired: (user) => `Todo bien: las tarjetas del perfil de ${user} salen de su propio repositorio.`,
  unfinished: (user) => `El README de ${user} ya está cambiado, pero faltan imágenes.`,
  own: (n) =>
    n === 1
      ? "Este README ya tiene 1 tarjeta de aquí, y su imagen está en su sitio."
      : `Este README ya tiene ${n} tarjetas de aquí, y sus imágenes están en su sitio.`,
  ownMissing: (names) =>
    `El README muestra estas imágenes, pero el workflow no las ha guardado: ${names}. La ejecución dice qué ha fallado.`,
  addText:
    'Ya tienes este workflow. El botón copia el nuevo y abre el tuyo: selecciónalo todo, pega y pulsa "Commit changes". Solo cambia esto:',
  nothingNew: "El workflow de tu repositorio ya tiene estas tarjetas, así que aquí no hay nada que hacer.",
  byHand:
    "Ya hay un archivo con este nombre, y no es como lo escribe esta página. Añade estas líneas a su lista de tarjetas:",
  lines: "Líneas nuevas",
  wholeWorkflow: "Ver el workflow entero",
  one: "1. Añade el workflow",
  oneText:
    'El botón abre GitHub con este archivo ya escrito: pulsa "Commit changes". Dibuja las tarjetas en ese momento y después una vez al día.',
  create: "Crearlo en GitHub",
  two: "2. Espera a las imágenes",
  twoText: "Tarda uno o dos minutos. No cambies el README antes: no tendría imágenes que mostrar.",
  runs: "Ver las ejecuciones",
  look: "¿Ya están?",
  looking: "Buscando las imágenes…",
  ready: "Las imágenes ya están. Sigue con el paso 3.",
  notYet: "Todavía no. Prueba otra vez en un minuto. Si no llegan, la ejecución dice qué ha fallado.",
  missingSome: (names) => `Todavía faltan algunas: ${names}. Si no llegan, la ejecución dice qué ha fallado.`,
  change: "Cambia el README",
  threeOthers:
    'Cambian las direcciones de las tarjetas rotas y las imágenes que has elegido.El botón copia el README nuevo y abre el tuyo: selecciónalo todo, pega y pulsa "Commit changes".',
  onlyOthers:
    'Solo cambian las imágenes que has elegido.El botón copia el README nuevo y abre el tuyo: selecciónalo todo, pega y pulsa "Commit changes".',
  threeText:
    'Solo cambian las direcciones de las tarjetas rotas. El botón copia el README nuevo y abre el tuyo: selecciónalo todo, pega y pulsa "Commit changes".',
  copyEdit: "Copiar y abrir GitHub",
  quick: "Más rápido y con el diseño original: cambiar solo la dirección",
  quickText:
    'Estas tarjetas también funcionan en otros servidores, con las mismas opciones. Cambias el README y ya está: sin workflow. Pero siguen siendo servidores de otras personas, y si paran, tus tarjetas se romperán otra vez. El botón copia el README nuevo y abre el tuyo: selecciónalo todo, pega y pulsa "Commit changes".',
  quickReadme: "README nuevo, solo con otras direcciones",
  quickLeft: (n) =>
    n === 1
      ? "1 tarjeta rota no tiene otro servidor, así que de este modo sigue rota."
      : `${n} tarjetas rotas no tienen otro servidor, así que de este modo siguen rotas.`,
  copy: "Copiar",
  copied: "Copiado",
  blocked: "El navegador no dejó copiar. Abre el texto entero de arriba, selecciónalo y cópialo.",
  download: "Descargar",
  whole: "Ver el README entero",
  changes: "Qué cambia",
  workflow: "Archivo del workflow",
  newReadme: "README nuevo",
  removed: "Antes: ",
  added: "Después: ",
  foot: "La página solo lee datos públicos de GitHub. No hay rastreo. Sin relación con GitHub ni con los proyectos cuyas tarjetas sustituye.",
};
