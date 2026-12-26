export default {
  id: "contributed",
  name: "GitHub Repository Contribution Stats",
  card: "contributed",
  user: "username",
  matches: (url) =>
    /(^|[.-])(github-contributor-stats|github-repository-contribution-stats)([.-]|$)/.test(url.hostname) &&
    /^\/api\/?$/.test(url.pathname),
  noEffect: ["cache_seconds", "layout"],
};
