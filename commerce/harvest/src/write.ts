/**
 * Outputs are files. JSON Lines first, one object per line with the
 * columns in SCHEMA.md order, which is the canonical dataset and what the
 * tests compare byte for byte. A Parquet twin is then derived from each
 * JSONL with hyparquet-writer, column by column: a STRING column carries a
 * JSONL string as it is and any other JSON value as its JSON text; an
 * INT64 column a JSON integer; a BOOLEAN column a JSON boolean; null stays
 * null.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parquetWriteFile } from "hyparquet-writer";
import { TABLES, type Column } from "./schema.js";
import { HARVEST_VERSION } from "./version.js";

export type Row = object;

/** Serialize rows as JSON Lines, columns in table order, `\n` after every line. */
export function toJsonl(rows: readonly Row[], columns: readonly Column[]): string {
  let out = "";
  for (const row of rows) {
    const ordered: Record<string, unknown> = {};
    const r = row as Record<string, unknown>;
    for (const c of columns) ordered[c.name] = r[c.name] === undefined ? null : r[c.name];
    out += `${JSON.stringify(ordered)}\n`;
  }
  return out;
}

function parquetValue(value: unknown, type: Column["type"]): unknown {
  if (value === null || value === undefined) return null;
  switch (type) {
    case "STRING":
      return typeof value === "string" ? value : JSON.stringify(value);
    case "INT64":
      return typeof value === "number" && Number.isInteger(value) ? BigInt(value) : null;
    case "BOOLEAN":
      return typeof value === "boolean" ? value : null;
  }
}

/** Write the Parquet twin of a JSONL table. */
export function writeParquet(file: string, rows: readonly Row[], columns: readonly Column[]): void {
  parquetWriteFile({
    filename: file,
    columnData: columns.map((c) => ({ name: c.name, type: c.type, nullable: true, data: rows.map((r) => parquetValue((r as Record<string, unknown>)[c.name], c.type)) })),
    createdBy: `pagefront-harvest ${HARVEST_VERSION}`,
  });
}

export interface WrittenFile {
  path: string;
  rows: number;
}

/** Write one table to `<dir>/<name>.jsonl` and, when asked, `<dir>/<name>.parquet`. */
export function writeTable(dir: string, name: string, table: keyof typeof TABLES, rows: readonly Row[], parquet: boolean): WrittenFile[] {
  mkdirSync(dir, { recursive: true });
  const columns = TABLES[table];
  const jsonl = join(dir, `${name}.jsonl`);
  writeFileSync(jsonl, toJsonl(rows, columns));
  const written: WrittenFile[] = [{ path: jsonl, rows: rows.length }];
  if (parquet) {
    const pq = join(dir, `${name}.parquet`);
    writeParquet(pq, rows, columns);
    written.push({ path: pq, rows: rows.length });
  }
  return written;
}
