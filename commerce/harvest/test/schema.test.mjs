/** SCHEMA.md and the code agree on every table: column names, order and Parquet types. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { TABLES } from "../dist/index.js";

const here = dirname(fileURLToPath(import.meta.url));
const md = readFileSync(join(here, "..", "SCHEMA.md"), "utf8");

/** The rows of the markdown table under `## <table>`: [column, type]. */
function documented(table) {
  const section = md.split(/^## /m).find((s) => s.startsWith(`\`${table}\``));
  assert.ok(section, `SCHEMA.md has a section for ${table}`);
  return section
    .split("\n")
    .filter((l) => /^\| `/.test(l))
    .map((l) => l.split("|").map((c) => c.trim()))
    .map((cells) => [cells[1].replace(/`/g, ""), cells[3]]);
}

for (const table of Object.keys(TABLES)) {
  test(`SCHEMA.md lists the columns of ${table} as the code declares them`, () => {
    assert.deepEqual(
      documented(table),
      TABLES[table].map((c) => [c.name, c.type])
    );
  });
}
