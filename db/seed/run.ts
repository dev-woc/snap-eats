import { openScriptDb } from "../../scripts/script-db";
import { GEOCODE_FAILURES } from "./data";
import { seed } from "./seed";

async function main() {
  const { db, close } = openScriptDb();
  try {
    await seed(db);
    const [{ n }] = await db.query("SELECT count(*)::int AS n FROM vendors");
    console.log(`Seed complete. vendors: ${n}`);
    if (GEOCODE_FAILURES.length > 0) {
      const list = GEOCODE_FAILURES.map((f) => `${f.name} (${f.status}: ${f.reason})`).join("; ");
      console.warn(`[geocode] ${GEOCODE_FAILURES.length} vendors have no coordinates: ${list}`);
    }
  } finally {
    await close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
