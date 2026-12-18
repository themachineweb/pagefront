/** The CLI: usage, and `report` on a run folder. `run` is exercised through the library by run.test.mjs. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { replay } from "./scenarios.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const cli = join(here, "..", "dist", "cli.js");
const runCli = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" });

test("no command prints the usage and exits 2; --help exits 0", () => {
  const none = runCli();
  assert.equal(none.status, 2);
  assert.match(none.stderr, /pagefront-harvest run/);
  assert.equal(runCli("--help").status, 0);
});

test("report <run dir> prints the run's counts", async () => {
  const { result } = await replay("first");
  const out = runCli("report", result.dir);
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /^Run 20260101T000000Z/);
  assert.match(out.stdout, /Shops: 1\n  harvested: 1/);
  assert.match(out.stdout, /Feeds: 10\n  this run:\n    discarded: 1\n    fetched: 6\n    invalid: 1\n    license_read_only: 2/);
  assert.match(out.stdout, /  licenses:\n    CC-BY-NC-4.0: 1\n    CDLA-Permissive-2.0: 7/);
  assert.match(out.stdout, /Offers: 8\n/);
  assert.match(out.stdout, /  dropped:\n    duplicate_id: 1/);
  assert.match(out.stdout, /Offers: 8/);
  assert.match(out.stdout, /Retired: 0/);
});
