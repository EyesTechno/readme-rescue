export default {
  id: "trophies",
  name: "GitHub Profile Trophy",
  card: "trophies",
  user: "username",
  matches: (url) =>
    /(^|[.-])(github-profile-trophy|github-trophies)([.-]|$)/.test(url.hostname) && /^\/?$/.test(url.pathname),
};
