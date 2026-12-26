// Starts the MCP server for the tests and talks to it with the official client. Only the network is not real.
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport, getDefaultEnvironment } from "@modelcontextprotocol/client/stdio";

const FAKE = new URL("./fake-github.js", import.meta.url).href;

// Loads the network of the tests before the server. It also works with NODE_OPTIONS.
export const WITH_FAKE = `--import=${FAKE}`;

// "t" is the test, which closes the client at its end. "asked" gives what the server asked to the network, and "said"
// all its stderr.
export async function connect(t, { command, args, env = {}, mode }) {
  const options = mode ? { versionNegotiation: { mode } } : {};
  const client = new Client({ name: "test", version: "1.0.0" }, options);
  const transport = new StdioClientTransport({
    command,
    args,
    env: { ...getDefaultEnvironment(), ...env },
    stderr: "pipe",
  });
  let said = "";
  transport.stderr.on("data", (part) => {
    said += part;
  });
  await client.connect(transport);
  t.after(() => client.close());
  return {
    client,
    said: () => said,
    asked: () => Array.from(said.matchAll(/^ASKED (.*)$/gm), ([, one]) => JSON.parse(one)),
  };
}
