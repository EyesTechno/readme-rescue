// What a release publishes. With the folder of an unpacked bundle in BUNDLE, it is that server that starts.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { WITH_FAKE, connect } from "./mcp-client.js";

const root = join(import.meta.dirname, "..");
const read = (file, folder = root) => JSON.parse(readFileSync(join(folder, file)));
const folder = process.env.BUNDLE || root;
const manifest = read("manifest.json", folder);
const REPO = "https://github.com/EyesTechno/readme-rescue";

test("the files of a release agree", () => {
  const { name, version, license, engines } = read("package.json");
  const lock = read("package-lock.json");
  const server = read("server.json");
  const [bundle, ...rest] = server.packages;
  const versions = [lock.version, lock.packages[""].version, manifest.version, server.version, bundle.version];
  for (const one of versions) assert.equal(one, version);
  assert.equal(manifest.name, name);
  assert.equal(manifest.license, license);
  assert.equal(manifest.compatibility.runtimes.node, engines.node);

  // The registry tells capital letters apart, and takes 100 characters at most.
  assert.equal(server.name, `io.github.EyesTechno/${name}`);
  assert.equal(server.description, manifest.description);
  assert.ok(server.description.length <= 100);
  assert.equal(server.repository.url, REPO);

  assert.equal(rest.length, 0);
  assert.equal(bundle.identifier, `${REPO}/releases/download/v${version}/${name}.mcpb`);
  const variables = bundle.environmentVariables.map((one) => [one.name, one.isRequired, one.isSecret]);
  const expected = Object.keys(manifest.server.mcp_config.env).map((variable) => [variable, false, true]);
  assert.deepEqual(variables, expected);
});

// Starts the server as a client that installs the bundle does, with what the person gives for its settings.
function start(t, given = {}) {
  const values = { __dirname: folder };
  for (const [key, setting] of Object.entries(manifest.user_config)) {
    values[`user_config.${key}`] = given[key] ?? setting.default;
  }
  // As in "${user_config.token}".
  const fill = (text) =>
    text.replace(/\$\{([^}]+)\}/g, (all, key) => {
      assert.notEqual(values[key], undefined, `${all} has no value`);
      return values[key];
    });
  const { command, args, env } = manifest.server.mcp_config;
  const filled = Object.fromEntries(Object.entries(env).map(([key, value]) => [key, fill(value)]));
  return connect(t, { command, args: args.map(fill), env: { ...filled, NODE_OPTIONS: WITH_FAKE } });
}

test("the server starts as the manifest says, with a token or without", async (t) => {
  for (const [given, sent] of [
    [{}, false],
    [{ token: "ghp_mine" }, true],
  ]) {
    const { client, asked } = await start(t, given);
    const { tools } = await client.listTools();
    assert.equal(client.getServerVersion().version, manifest.version);
    assert.deepEqual(
      tools.map((tool) => tool.name),
      manifest.tools.map((tool) => tool.name),
    );
    const call = async (name) =>
      (await client.callTool({ name, arguments: { username: "octocat" } })).structuredContent;
    assert.equal((await call("check_profile_readme")).summary, "2 of 3 known cards on octocat's profile are broken.");
    assert.equal((await call("repair_profile_readme")).workflow.action, "create");
    // The token is only for the API, never for the images.
    for (const { host, token } of asked()) assert.equal(token, sent && host === "api.github.com");
    assert.ok(asked().length);
  }
});
