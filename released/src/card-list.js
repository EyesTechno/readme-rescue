// Reads the list of cards of the workflow. Each line is "folder/file.svg: card?option=value".
const LINE = /^(\S+\.svg)\s*:\s*([a-z][a-z-]*)(?:\?(\S*))?$/;
const PATH = /^[\w-][\w.-]*(?:\/[\w-][\w.-]*)*$/;

export function readCardList(text, cards) {
  const seen = new Set();
  const list = text.split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith("#")).map((line) => {
    const [, file, id, query = ""] = LINE.exec(line) || [];
    if (!file) throw new Error(`This line is not a card: "${line}". Write it like "profile-cards/stats.svg: stats?theme=dark".`);
    if (!PATH.test(file)) throw new Error(`"${file}" is not a valid place for a card. Use a path inside the repository, with letters, numbers, dots and dashes.`);
    if (seen.has(file.toLowerCase())) throw new Error(`Two cards use the same file: "${file}".`);
    seen.add(file.toLowerCase());
    const card = cards.find((one) => one.id === id);
    if (!card) throw new Error(`There is no card called "${id}". These are the cards: ${cards.map((one) => one.id).join(", ")}.`);
    return { file, card, options: Object.fromEntries(new URLSearchParams(query)) };
  });
  if (!list.length) throw new Error('There are no cards to draw. Add at least one line to "cards", like "profile-cards/stats.svg: stats".');
  return list;
}
