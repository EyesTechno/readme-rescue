export default {
  id: "streak",
  name: "GitHub Readme Streak Stats",
  card: "streak",
  user: "user",
  matches: (url) => /streak-stats/.test(url.hostname) && /^\/?$/.test(url.pathname),
  noEffect: ["disable_animations", "type"],
};
