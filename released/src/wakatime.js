// Reads the public numbers of a WakaTime profile. They need no key: it is what anyone sees there.
const sleep = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));

export async function wakatime(user, { fetch: ask = fetch, wait = sleep } = {}) {
  for (let attempt = 1; ; attempt++) {
    let problem;
    try {
      const response = await ask(`https://wakatime.com/api/v1/users/${encodeURIComponent(user)}/stats`, { headers: { "User-Agent": "readme-rescue" }, signal: AbortSignal.timeout(30000) });
      if (response.status === 404) throw Object.assign(new Error(`There is no public WakaTime profile called "${user}".`), { final: true });
      const { data } = response.ok ? await response.json() : {}, languages = data?.languages ?? [];
      // When it has not counted yet, it says so and gives an empty list.
      if (data && (languages.length || !data.is_language_usage_visible || data.is_up_to_date || data.percent_calculated === 100)) {
        return { range: data.range, since: data.human_readable_range, visible: data.is_language_usage_visible, languages: languages.map((one) => ({ name: String(one.name), seconds: Number(one.total_seconds) || 0 })) };
      }
      problem = data ? "WakaTime is still counting. The next run will try again." : `WakaTime answered: error ${response.status}`;
    } catch (error) {
      if (error.final) throw error;
      problem = `WakaTime could not be reached: ${error.message}`;
    }
    if (attempt === 3) throw new Error(problem);
    await wait(attempt * 10);
  }
}
