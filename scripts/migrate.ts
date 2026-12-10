import { applyMigrations } from "../src/lib/migrate";
import { openScriptDb } from "./script-db";

async function main() {
  const { db, exec, close } = openScriptDb();
  try {
    const applied = await applyMigrations(db, exec);
    console.log(applied.length ? `Applied: ${applied.join(", ")}` : "No pending migrations.");
  } finally {
    await close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
