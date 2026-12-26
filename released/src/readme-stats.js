// What the services of github-readme-stats share.

// Also its successor github-stats-extended and the copies people run under similar names.
export const isReadmeStats = (url) =>
  /(^|[.-])(github-readme-stats|github-stats-extended|github-stats-alpha)([.-]|$)/.test(url.hostname);

// Options that did nothing to the picture, or that only slowed it down. count_private was removed there.
export const noEffect = ["cache_seconds", "disable_animations", "count_private"];
