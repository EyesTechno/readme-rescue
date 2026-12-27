export default {
  lead: "Trova le schede rotte di un profilo GitHub e recupera lo stesso README con altre che funzionano.",
  user: "Nome utente GitHub",
  go: "Controlla il profilo",
  language: "Lingua",
  intro:
    "Le nuove schede sono immagini nel tuo repository, disegnate una volta al giorno da una GitHub Action. Senza login, senza token personale e senza un altro server che possa sparire.",
  checking: "Lettura del README…",
  loading: (done, all) => `Controllo delle immagini: ${done} di ${all}`,
  invalid: "Scrivi un nome utente GitHub valido.",
  missing:
    "Questo utente non ha un README del profilo. Si trova in un repository pubblico con lo stesso nome dell'utente.",
  offline: "Impossibile raggiungere GitHub. Controlla la connessione.",
  limit: (time) =>
    `È stato raggiunto il limite di richieste di GitHub. Riprova ${time ? `alle ${time}` : "più tardi"}.`,
  failed: "GitHub ha restituito un errore. Riprova più tardi.",
  encoding: "Il README non è salvato in UTF-8, quindi non si può modificare senza rischi.",
  none: (user) => `${user} non ha schede che questa pagina conosca, quindi non c'è niente da riparare.`,
  fine: (user, n) =>
    `Tutto bene: ${n === 1 ? "l'unica scheda conosciuta" : `le ${n} schede conosciute`} del profilo di ${user} ${n === 1 ? "è visibile" : "sono visibili"}.`,
  found: (user, broken, all) =>
    `${broken} di ${all} ${all === 1 ? "scheda conosciuta" : "schede conosciute"} del profilo di ${user} ${broken === 1 ? "è rotta" : "sono rotte"}.`,
  states: { broken: "Rotta", works: "Funziona", unsure: "Nessuna risposta" },
  kept: { works: "Resta com'è.", unsure: "Ha impiegato troppo a rispondere, quindi resta com'è. Riprova più tardi." },
  before: "Prima",
  after: "Dopo",
  nothing: "Qui chi visita il profilo non vede nessuna immagine.",
  showsError: "Chi visita il profilo vede qui un errore, non la scheda.",
  sample: "Numeri di esempio. L'azione disegna quelli veri.",
  alt: (name) => `${name}, con numeri di esempio`,
  ignored: (names) => `La nuova scheda non usa: ${names}.`,
  other: (user) => `Questa scheda è di ${user}.`,
  useOwn: (user) => `Mostra invece i numeri di ${user}`,
  gone: (user, owner) =>
    `Su GitHub non c'è più nessun utente di nome ${user}, quindi questa scheda mostra i numeri di ${owner}.`,
  jump: (n) => `${n === 1 ? "Riparala" : "Riparale"} in 3 passaggi`,
  layout: (name) => `Il layout "${name}" non è disponibile, quindi la scheda è disegnata come un elenco.`,
  others: (n) =>
    n === 1
      ? "Anche un'altra immagine è rotta, ma qui non c'è una scheda che la sostituisca."
      : `Anche altre ${n} immagini sono rotte, ma qui non c'è una scheda che le sostituisca.`,
  othersText:
    "Restano come sono, a meno che tu non scelga di cambiarle. Alcune potrebbero non funzionare solo per un po'.",
  correct: "Usa l'indirizzo dove si trova ora",
  remove: "Toglila dal README",
  steps: "Come ripararlo",
  yours: (user) => `Solo ${user} può farlo, nel proprio repository.`,
  repaired: (user) => `Tutto bene: le schede del profilo di ${user} vengono dal suo repository.`,
  unfinished: (user) => `Il README di ${user} è già cambiato, ma mancano delle immagini.`,
  own: (n) =>
    n === 1
      ? "Questo README contiene già 1 scheda creata qui, e la sua immagine è al suo posto."
      : `Questo README contiene già ${n} schede create qui, e le loro immagini sono al loro posto.`,
  ownMissing: (names) =>
    `Il README mostra queste immagini, ma il workflow non le ha salvate: ${names}. L'esecuzione dice che cosa è andato storto.`,
  addText:
    'Hai già questo workflow. Il pulsante copia quello nuovo e apre il tuo: seleziona tutto, incolla e premi "Commit changes". Cambia solo questo:',
  nothingNew: "Il workflow del tuo repository ha già queste schede, quindi qui non c'è niente da fare.",
  byHand:
    "C'è già un file con questo nome, e non è come lo scrive questa pagina. Aggiungi queste righe al suo elenco di schede:",
  lines: "Righe nuove",
  wholeWorkflow: "Vedi il workflow intero",
  one: "1. Aggiungi il workflow",
  oneText:
    'Il pulsante apre GitHub con questo file già scritto: premi "Commit changes". Disegna le schede in quel momento e poi una volta al giorno.',
  create: "Crealo su GitHub",
  two: "2. Aspetta le immagini",
  twoText: "Ci vogliono uno o due minuti. Non cambiare il README prima: non avrebbe immagini da mostrare.",
  runs: "Vedi le esecuzioni",
  look: "Sono pronte?",
  looking: "Ricerca delle immagini…",
  ready: "Le immagini sono pronte. Vai al passaggio 3.",
  notYet: "Non ancora. Riprova tra un minuto. Se non arrivano, l'esecuzione dice che cosa è andato storto.",
  missingSome: (names) =>
    `Ne mancano ancora alcune: ${names}. Se non arrivano, l'esecuzione dice che cosa è andato storto.`,
  change: "Cambia il README",
  threeOthers:
    'Cambiano gli indirizzi delle schede rotte e le immagini che hai scelto.Il pulsante copia il nuovo README e apre il tuo: seleziona tutto, incolla e premi "Commit changes".',
  onlyOthers:
    'Cambiano solo le immagini che hai scelto.Il pulsante copia il nuovo README e apre il tuo: seleziona tutto, incolla e premi "Commit changes".',
  threeText:
    'Cambiano solo gli indirizzi delle schede rotte. Il pulsante copia il nuovo README e apre il tuo: seleziona tutto, incolla e premi "Commit changes".',
  copyEdit: "Copia e apri GitHub",
  quick: "Più veloce, con il design originale: cambiare solo l'indirizzo",
  quickText:
    'Queste schede funzionano anche su altri server, con le stesse opzioni. Cambi il README e basta: senza workflow. Ma sono sempre server di altre persone, e se si fermano le tue schede si romperanno di nuovo. Il pulsante copia il nuovo README e apre il tuo: seleziona tutto, incolla e premi "Commit changes".',
  quickReadme: "Nuovo README, solo con altri indirizzi",
  quickLeft: (n) =>
    n === 1
      ? "1 scheda rotta non ha un altro server, quindi in questo modo resta rotta."
      : `${n} schede rotte non hanno un altro server, quindi in questo modo restano rotte.`,
  copy: "Copia",
  copied: "Copiato",
  blocked: "Il browser non ha permesso di copiare. Apri il testo intero qui sopra, selezionalo e copialo.",
  download: "Scarica",
  whole: "Vedi il README intero",
  changes: "Che cosa cambia",
  workflow: "File del workflow",
  newReadme: "Nuovo README",
  removed: "Prima: ",
  added: "Dopo: ",
  foot: "La pagina legge solo dati pubblici di GitHub. Non c'è tracciamento. Nessun legame con GitHub né con i progetti di cui sostituisce le schede.",
};
