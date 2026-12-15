#!/usr/bin/env node
/**
 * `pagefront-harvest run [--shops file] [--out dir] [--state dir] [--force] [--no-parquet]`
 * `pagefront-harvest report <run dir>`
 */
import { run } from "./run.js";
import { readReport, renderReport } from "./report.js";
import { HARVEST_VERSION } from "./version.js";

const USAGE = `pagefront-harvest ${HARVEST_VERSION}

  pagefront-harvest run [--shops <file>] [--out <dir>] [--state <dir>] [--force] [--no-parquet]
      Harvest every shop of the shops file (default shops.txt) into <out>/<run id>/
      (default out/), with state under <state> (default state/). --force fetches a
      Feed before its expires_at.
  pagefront-harvest report <run dir>
      Print the run's report.
`;

function arg(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

async function main(argv: string[]): Promise<number> {
  const [command, ...args] = argv;
  if (command === "run") {
    const result = await run({
      shopsFile: arg(args, "--shops") ?? "shops.txt",
      outDir: arg(args, "--out") ?? "out",
      stateDir: arg(args, "--state") ?? "state",
      force: args.includes("--force"),
      parquet: !args.includes("--no-parquet"),
    });
    process.stdout.write(`${result.dir}\n`);
    process.stdout.write(renderReport(result.report));
    return 0;
  }
  if (command === "report" && args[0]) {
    process.stdout.write(renderReport(readReport(args[0])));
    return 0;
  }
  process.stderr.write(USAGE);
  return command === "--help" || command === "-h" ? 0 : 2;
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (e) => {
    process.stderr.write(`${(e as Error).message}\n`);
    process.exit(1);
  }
);
