/**
 * Regenerate test/expected/ from the scenarios. Run deliberately, after a
 * change that legitimately alters the dataset, and review the diff against
 * SCHEMA.md before committing it, as commerce/lint/test/README.md says for
 * the linter's expected reports: a failing comparison is a signal first
 * and a stale expectation second.
 */
import { cpSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { replay, SCENARIOS } from "./scenarios.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const expected = join(here, "expected");

for (const name of Object.keys(SCENARIOS)) {
  const { result } = await replay(name);
  const target = join(expected, name);
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  for (const file of readdirSync(result.dir)) if (file.endsWith(".jsonl") || file === "report.json") cpSync(join(result.dir, file), join(target, file));
  console.log(`${name}: ${readdirSync(target).length} files`);
}
