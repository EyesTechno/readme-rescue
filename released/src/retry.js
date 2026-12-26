// Asks other servers more than once, because they can fail for a moment.
const ATTEMPTS = 3;

export const sleep = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));

// An error that asking again would not change.
export const lasting = (message, more) => Object.assign(new Error(message), { isLasting: true, ...more });

// "ask" gives { answer }, or { problem, pause } to ask again after those seconds. "unreachable" goes before the text
// of an error of the network.
export async function retry(ask, { wait = sleep, pauseFor, unreachable }) {
  for (let attempt = 1; ; attempt++) {
    const {
      answer,
      problem,
      pause = pauseFor(attempt),
    } = await ask().catch((error) => {
      if (error.isLasting) throw error;
      return { problem: `${unreachable}: ${error.message}` };
    });
    if (!problem) return answer;
    if (attempt === ATTEMPTS) throw new Error(problem);
    await wait(pause);
  }
}
