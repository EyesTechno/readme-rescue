// Builds the page and serves it, for the browser tests and to try it by hand.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import "../build.js";

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const root = join(import.meta.dirname, "..", "_site");
const port = Number(process.env.PORT) || 8124;

const server = createServer(async (request, response) => {
  const path = normalize(new URL(request.url, "http://localhost").pathname);
  // "normalize" uses the separator of the system.
  const file = join(root, path === normalize("/") ? "index.html" : path);
  try {
    const body = await readFile(file);
    const type = TYPES[extname(file)] || "text/plain";
    response.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" }).end(body);
  } catch {
    response.writeHead(404).end();
  }
});
server.listen(port, "localhost", () => console.log(`http://localhost:${port}`));
