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
      read("supabase/usuarios.template.sql", "utf8")
        .replaceAll("{{ADMIN}}", emails[0])
        .replaceAll("{{CONSULTA}}", emails[1]),
    );
    await db.exec("set role authenticated");
    const manage = (email, action) =>
      db.query("select public.gestionar_acceso($1,$2)", [email, action]);
    const list = () => db.query("select * from public.usuarios_skonwak()");
    assert.equal((await list()).rows.length, 2);
    await assert.rejects(manage(emails[0], "suspender"), /protegida/);
    await manage(" C@example.org ", "autorizar");
    assert.equal((await list()).rows[2].verificado, false);
    await assert.rejects(manage("c@example.org", "autorizar"), /ya figura/);
    await manage(emails[1], "suspender");
    await db.exec("set demo.uid='00000000-0000-0000-0000-000000000002'");
    assert.equal((await db.query("select * from fincas")).rows.length, 0);
    await db.exec("set demo.uid='00000000-0000-0000-0000-000000000001'");
    await manage(emails[1], "reactivar");
    await db.exec(
      "set role authenticated;insert into fincas(nombre,ubicacion,area_total_ha,responsable) values ('Privada','A',1,'Y')",
    );
    await db.exec(
      "insert into lotes(id_finca,codigo_lote,nombre,area_m2) values(1,'A','L',1),(3,'B','L',2)",
    );
    await db.exec("set demo.uid='00000000-0000-0000-0000-000000000002'");
    assert.equal((await db.query("select * from fincas")).rows.length, 2);
    assert.equal((await db.query("select * from lotes")).rows.length, 1);
    await assert.rejects(list(), /Solo administración/);
    await assert.rejects(
      manage("d@example.org", "autorizar"),
      /Solo administración/,
    );
    await assert.rejects(
      db.query("select * from skonwak_privado.accesos"),
      /permission/,
    );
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
