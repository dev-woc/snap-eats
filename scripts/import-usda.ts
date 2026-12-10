import fs from "node:fs";
import { importUsda, parseUsdaCsv } from "../src/lib/usda";
import { openScriptDb } from "./script-db";

// Usage: npm run import:usda -- path/to/usda-snap-retailers.csv
// Download the CSV export from https://www.fns.usda.gov/snap/retailer-locator (filter: Boston, MA).
async function main() {
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: npm run import:usda -- <usda-retailers.csv>");
    process.exit(1);
  }
  const rows = parseUsdaCsv(fs.readFileSync(file, "utf8"));
  const { db, close } = openScriptDb();
  try {
    const r = await importUsda(db, rows);
    console.log(`USDA import: inserted ${r.inserted}, skipped ${r.skipped}`);
  } finally {
    await close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
