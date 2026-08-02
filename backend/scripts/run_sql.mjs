// Runs a .sql file against DATABASE_URL from backend/.env.
//
//   node scripts/run_sql.mjs ../seed_demo_full.sql   (run from backend/)
//
// Uses the simple query protocol so a multi-statement file with its own
// BEGIN/COMMIT is sent as one unit — the extended protocol postgres.js uses by
// default rejects more than one statement per call.
import postgres from "postgres";
import { readFileSync } from "fs";
import { dirname, join, resolve } from "path";
import { fileURLToPath } from "url";

const here = dirname(fileURLToPath(import.meta.url));
const env = Object.fromEntries(
  readFileSync(join(here, "..", ".env"), "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    })
);

if (!process.argv[2]) {
  console.error("usage: node run_sql.mjs <file.sql>");
  process.exit(1);
}
const file = resolve(process.argv[2]);

const sql = postgres(env.DATABASE_URL, { max: 1, idle_timeout: 60 });
try {
  await sql.unsafe(readFileSync(file, "utf8")).simple();
  console.log(`ok: ${file}`);
} catch (e) {
  console.error(`FAILED: ${e.message}`);
  if (e.position) console.error(`  at character ${e.position}`);
  if (e.detail) console.error(`  detail: ${e.detail}`);
  if (e.where) console.error(`  where: ${e.where}`);
  process.exitCode = 1;
} finally {
  await sql.end();
}
