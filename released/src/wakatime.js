// Reads the public numbers of a WakaTime profile. They need no key: it is what anyone sees there.
import { lasting, retry } from "./retry.js";

const TIMEOUT = 30000;

// When it has not counted yet, it says so and gives an empty list.
const isReady = (data) =>
  data.languages?.length > 0 ||
  !data.is_language_usage_visible ||
  data.is_up_to_date ||
  data.percent_calculated === 100;

const toNumbers = ({ range, human_readable_range: since, is_language_usage_visible: visible, languages }) => ({
  range,
  since,
  visible,
  languages: (languages ?? []).map((one) => ({ name: String(one.name), seconds: Number(one.total_seconds) || 0 })),
});

export async function wakatime(user, { fetch: ask = fetch, wait } = {}) {
  const address = `https://wakatime.com/api/v1/users/${encodeURIComponent(user)}/stats`;
  const read = async () => {
    const response = await ask(address, {
      headers: { "User-Agent": "readme-rescue" },
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (response.status === 404) throw lasting(`There is no public WakaTime profile called "${user}".`);
    const { data } = response.ok ? await response.json() : {};
    if (!data) return { problem: `WakaTime answered: error ${response.status}` };
    if (!isReady(data)) return { problem: "WakaTime is still counting. The next run will try again." };
    return { answer: toNumbers(data) };
  };
  return retry(read, {
    wait,
    pauseFor: (attempt) => attempt * 10,
    unreachable: "WakaTime could not be reached",
  });
}
