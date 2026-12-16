import { PGlite } from "@electric-sql/pglite";
import mock from "../../tests/mock.sql?raw";
import base from "../../supabase/schema.sql?raw";
import upgrade from "../../supabase/migrations/202612160001_integridad.sql?raw";
import seed from "../../supabase/seed.sql?raw";
export async function start() {
  const db = new PGlite();
  await db.exec(
    [mock, base, upgrade, "set role authenticated;", seed].join("\n"),
  );
  return db;
}
