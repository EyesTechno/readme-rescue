// Asks GitHub's GraphQL API with the token that GitHub Actions gives to every workflow.
import { lasting, retry } from "./retry.js";

const API = "https://api.github.com/graphql";
const TIMEOUT = 30000;
const LONGEST_PAUSE = 60;

// The errors that are the same if it is asked again.
const LASTING = /^(NOT_FOUND|FORBIDDEN|INSUFFICIENT_SCOPES|STALE_DATA|UNPROCESSABLE|RATE_LIMITED)$/;

function isLimited({ status }, body, error) {
  const isForbidden = status === 403 && /rate limit/i.test(body.message);
  return error?.type === "RATE_LIMITED" || status === 429 || isForbidden;
}

// What an answer without data means: the problem, and the seconds to wait if GitHub says it.
function readProblem(response, body) {
  const [error] = body.errors || [];
  const limited = isLimited(response, body, error);
  const problem = limited
    ? "GitHub's request limit was reached. The next run will try again."
    : `GitHub answered: ${error?.message || body.message || `error ${response.status}`}`;

  const asked = Number(response.headers.get("retry-after"));
  const pause = asked > 0 ? asked : undefined;
  const isSameAgain = error ? LASTING.test(error.type) : response.status < 500 && !limited;
  if (isSameAgain || pause > LONGEST_PAUSE) throw lasting(problem, { type: error?.type });
  return { problem, pause };
}

export function client(token, { fetch: ask = fetch, wait } = {}) {
  const headers = {
    Authorization: `Bearer ${token}`,
    "User-Agent": "readme-rescue",
    "Content-Type": "application/json",
  };
  return function graphql(query, variables = {}) {
    const read = async () => {
      const response = await ask(API, {
        method: "POST",
        headers,
        body: JSON.stringify({ query, variables }),
        signal: AbortSignal.timeout(TIMEOUT),
      });
      const body = await response.json().catch(() => ({}));
      if (response.status === 401) throw lasting("GitHub did not accept the token.");
      if (response.ok && !body.errors?.[0]) return { answer: body.data };
      return readProblem(response, body);
    };
    return retry(read, {
      wait,
      pauseFor: (attempt) => attempt * 5,
      unreachable: "GitHub could not be reached",
    });
  };
}
