// What the services of github-readme-stats share.

// Also its successor github-stats-extended and the copies people run under similar names.
export const isReadmeStats = (url) =>
  /(^|[.-])(github-readme-stats|github-stats-extended|github-stats-alpha)([.-]|$)/.test(url.hostname);
