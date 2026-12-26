export default {
  id: "activity-graph",
  name: "GitHub Readme Activity Graph",
  card: "activity-graph",
  user: "username",
  matches: (url) => /activity-graph/.test(url.hostname) && /^\/graph\/?$/.test(url.pathname),
};
