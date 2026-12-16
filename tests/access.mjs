import { PGlite } from "@electric-sql/pglite";
import { readFileSync as read } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
const acl = read("supabase/acceso.template.sql", "utf8")
  .replaceAll("{{ADMIN}}", "a@example.org")
  .replaceAll("{{CONSULTA}}", "b@example.org");
const sql = read(
  "supabase/migrations/202612160001_integridad.sql",
  "utf8",
).replace(/commit;\s*$/, () => acl + "\ncommit;");
test("Reserva verificada y consulta limitada a dos fincas", async () => {
  const db = new PGlite();
  const run = (f) => db.exec(read(f, "utf8"));
  try {
    await run("tests/mock.sql");
    await db.exec(
      "alter table auth.users add email text, add email_confirmed_at timestamptz",
    );
    const emails = ["a@example.org", "b@example.org"];
    await db.query(
      "update auth.users set email=case when id=auth.uid() then $1::text else $2::text end",
      emails,
    );
    await run("supabase/schema.sql");
    await db.exec(
      "insert into fincas(nombre,ubicacion,area_total_ha,responsable) values ('A','B',1,'C'),('F','B',2,'D')",
    );
    await assert.rejects(db.exec(sql), /no rows/);
    await db.exec("rollback;update auth.users set email_confirmed_at=now()");
    await db.exec(sql);
    await db.exec(
      "set role authenticated;insert into fincas(nombre,ubicacion,area_total_ha,responsable) values ('Privada','A',1,'Y')",
    );
    await db.exec(
      "insert into lotes(id_finca,codigo_lote,nombre,area_m2) values(1,'A','L',1),(3,'B','L',2)",
    );
    await db.exec("set demo.uid='00000000-0000-0000-0000-000000000002'");
    assert.equal((await db.query("select * from fincas")).rows.length, 2);
    assert.equal((await db.query("select * from lotes")).rows.length, 1);
    assert.equal(
      (await db.query("update fincas set nombre='X' returning nombre")).rows
        .length,
      0,
    );
    await assert.rejects(
      db.exec(
        "insert into fincas(nombre,ubicacion,area_total_ha,responsable) values ('X','Y',1,'Z')",
      ),
      /row-level security/,
    );
  } finally {
    await db.close();
  }
});
