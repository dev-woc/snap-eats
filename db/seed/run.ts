import { openScriptDb } from "../../scripts/script-db";
import { seed } from "./seed";

async function main() {
  const { db, close } = openScriptDb();
  try {
    await seed(db);
    const [{ n }] = await db.query("SELECT count(*)::int AS n FROM vendors");
    console.log(`Seed complete. vendors: ${n}`);
  } finally {
    await close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
