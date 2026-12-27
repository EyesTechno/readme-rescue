export default {
  lead: "Trouvez les cartes cassées d'un profil GitHub et récupérez le même README avec d'autres qui fonctionnent.",
  user: "Nom d'utilisateur GitHub",
  go: "Vérifier le profil",
  language: "Langue",
  intro:
    "Les nouvelles cartes sont des images dans votre propre dépôt, dessinées une fois par jour par une GitHub Action. Sans connexion, sans jeton personnel et sans autre serveur qui puisse disparaître.",
  checking: "Lecture du README…",
  loading: (done, all) => `Vérification des images : ${done} sur ${all}`,
  invalid: "Saisissez un nom d'utilisateur GitHub valide.",
  missing:
    "Cet utilisateur n'a pas de README de profil. Il se trouve dans un dépôt public qui porte le même nom que l'utilisateur.",
  offline: "Impossible de joindre GitHub. Vérifiez votre connexion.",
  limit: (time) => `La limite de requêtes de GitHub est atteinte. Réessayez ${time ? `à ${time}` : "plus tard"}.`,
  failed: "GitHub a renvoyé une erreur. Réessayez plus tard.",
  encoding: "Le README n'est pas enregistré en UTF-8, il ne peut donc pas être modifié sans risque.",
  none: (user) => `${user} n'a aucune carte que cette page connaisse, il n'y a donc rien à réparer.`,
  fine: (user, n) =>
    `Tout va bien : ${n === 1 ? "la seule carte connue" : `les ${n} cartes connues`} du profil de ${user} ${n === 1 ? "est visible" : "sont visibles"}.`,
  found: (user, broken, all) =>
    `${broken} sur ${all} ${all === 1 ? "carte connue" : "cartes connues"} du profil de ${user} ${broken < 2 ? "est cassée" : "sont cassées"}.`,
  states: { broken: "Cassée", works: "Fonctionne", unsure: "Sans réponse" },
  kept: {
    works: "Elle reste comme elle est.",
    unsure: "La réponse a trop tardé, elle reste donc comme elle est. Réessayez plus tard.",
  },
  before: "Avant",
  after: "Après",
  nothing: "Les visiteurs ne voient aucune image ici.",
  showsError: "Les visiteurs voient ici une erreur, pas la carte.",
  sample: "Chiffres d'exemple. L'action dessine les vrais.",
  alt: (name) => `${name}, avec des chiffres d'exemple`,
  ignored: (names) => `La nouvelle carte n'utilise pas : ${names}.`,
  other: (user) => `Cette carte est celle de ${user}.`,
  useOwn: (user) => `Afficher plutôt les chiffres de ${user}`,
  gone: (user, owner) =>
    `Il n'y a plus d'utilisateur nommé ${user} sur GitHub, cette carte affiche donc les chiffres de ${owner}.`,
  jump: (n) => `${n === 1 ? "La réparer" : "Les réparer"} en 3 étapes`,
  layout: (name) => `La disposition « ${name} » n'est pas disponible, la carte est donc dessinée comme une liste.`,
  others: (n) =>
    n === 1
      ? "Une autre image est cassée aussi, mais il n'y a pas de carte pour elle ici."
      : `${n} autres images sont cassées aussi, mais il n'y a pas de carte pour elles ici.`,
  othersText:
    "Elles restent comme elles sont, sauf si vous choisissez de les modifier. Certaines ne sont peut-être en panne que pour un moment.",
  correct: "Utiliser l'adresse où elle se trouve maintenant",
  remove: "La retirer du README",
  steps: "Comment réparer",
  yours: (user) => `Seul le compte ${user} peut le faire, dans son propre dépôt.`,
  repaired: (user) => `Tout va bien : les cartes du profil de ${user} viennent de son propre dépôt.`,
  unfinished: (user) => `Le README de ${user} est déjà modifié, mais il manque des images.`,
  own: (n) =>
    n === 1
      ? "Ce README contient déjà 1 carte créée ici, et son image est en place."
      : `Ce README contient déjà ${n} cartes créées ici, et leurs images sont en place.`,
  ownMissing: (names) =>
    `Le README affiche ces images, mais le workflow ne les a pas enregistrées : ${names}. L'exécution indique ce qui a échoué.`,
  addText:
    "Vous avez déjà ce workflow. Le bouton copie le nouveau et ouvre le vôtre : sélectionnez tout, collez et appuyez sur « Commit changes ». Seul ceci change :",
  nothingNew: "Le workflow de votre dépôt a déjà ces cartes, il n'y a donc rien à faire ici.",
  byHand:
    "Il y a déjà un fichier avec ce nom, et il n'est pas écrit comme cette page le ferait. Ajoutez ces lignes à sa liste de cartes :",
  lines: "Nouvelles lignes",
  wholeWorkflow: "Voir le workflow entier",
  one: "1. Ajoutez le workflow",
  oneText:
    "Le bouton ouvre GitHub avec ce fichier déjà écrit : appuyez sur « Commit changes ». Il dessine les cartes à ce moment-là, puis une fois par jour.",
  create: "Le créer sur GitHub",
  two: "2. Attendez les images",
  twoText: "Cela prend une ou deux minutes. Ne modifiez pas le README avant : il n'aurait aucune image à afficher.",
  runs: "Voir les exécutions",
  look: "Sont-elles prêtes ?",
  looking: "Recherche des images…",
  ready: "Les images sont prêtes. Passez à l'étape 3.",
  notYet: "Pas encore. Réessayez dans une minute. Si elles n'arrivent pas, l'exécution indique ce qui a échoué.",
  missingSome: (names) =>
    `Il en manque encore : ${names}. Si elles n'arrivent pas, l'exécution indique ce qui a échoué.`,
  change: "Modifiez le README",
  threeOthers:
    "Les adresses des cartes cassées changent, ainsi que les images que vous avez choisies.Le bouton copie le nouveau README et ouvre le vôtre : sélectionnez tout, collez et appuyez sur « Commit changes ».",
  onlyOthers:
    "Seules les images que vous avez choisies changent.Le bouton copie le nouveau README et ouvre le vôtre : sélectionnez tout, collez et appuyez sur « Commit changes ».",
  threeText:
    "Seules les adresses des cartes cassées changent. Le bouton copie le nouveau README et ouvre le vôtre : sélectionnez tout, collez et appuyez sur « Commit changes ».",
  copyEdit: "Copier et ouvrir GitHub",
  quick: "Plus rapide, avec le design d'origine : changer seulement l'adresse",
  quickText:
    "Ces cartes fonctionnent aussi sur d'autres serveurs, avec les mêmes options. Vous modifiez le README et c'est tout : pas de workflow. Mais ces serveurs appartiennent toujours à d'autres personnes, et s'ils s'arrêtent, vos cartes seront à nouveau cassées. Le bouton copie le nouveau README et ouvre le vôtre : sélectionnez tout, collez et appuyez sur « Commit changes ».",
  quickReadme: "Nouveau README, seulement avec d'autres adresses",
  quickLeft: (n) =>
    n === 1
      ? "1 carte cassée n'a pas d'autre serveur, elle reste donc cassée avec cette méthode."
      : `${n} cartes cassées n'ont pas d'autre serveur, elles restent donc cassées avec cette méthode.`,
  copy: "Copier",
  copied: "Copié",
  blocked: "Le navigateur n'a pas permis de copier. Ouvrez le texte entier ci-dessus, sélectionnez-le et copiez-le.",
  download: "Télécharger",
  whole: "Voir le README entier",
  changes: "Ce qui change",
  workflow: "Fichier du workflow",
  newReadme: "Nouveau README",
  removed: "Avant : ",
  added: "Après : ",
  foot: "La page ne lit que des données publiques de GitHub. Il n'y a pas de suivi. Sans lien avec GitHub ni avec les projets dont elle remplace les cartes.",
};
