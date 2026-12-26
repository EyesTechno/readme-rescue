// Builds the page and serves it, for the browser tests and to try it by hand.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import "../build.js";

const root = join(import.meta.dirname, "..", "_site");
const port = Number(process.env.PORT) || 8124;
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

createServer(async (request, response) => {
  const path = normalize(new URL(request.url, "http://localhost").pathname);
  try {
    const file = join(root, path === "/" ? "index.html" : path), body = await readFile(file);
    response.writeHead(200, { "Content-Type": types[extname(file)] || "text/plain", "Cache-Control": "no-store" }).end(body);
  } catch { response.writeHead(404).end(); }
}).listen(port, "localhost", () => console.log(`http://localhost:${port}`));
