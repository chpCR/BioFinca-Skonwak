import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
const sql = (p) => readFileSync(p, "utf8");
test("13 tablas, permisos, saldos y trazabilidad", async () => {
  const db = new PGlite();
  try {
    for (const file of [
      "tests/mock.sql",
      "supabase/schema.sql",
      "supabase/migrations/202612160001_integridad.sql",
    ])
      await db.exec(sql(file));
    await db.exec("set role authenticated");
    await db.exec(sql("supabase/seed.sql"));
    const val = async (q) => Object.values((await db.query(q)).rows[0])[0];
    assert.equal(
      await val(
        "select count(*)::int from pg_tables where schemaname='public'",
      ),
      13,
    );
    assert.equal(await val("select costo_crc from aplicaciones"), "12900.00");
    const apply = (n) =>
      db.exec(
        "insert into aplicaciones(id_ciclo,id_batch,dosis_aplicada,responsable) values(1,1," +
          n +
          ",'Prueba')",
      );
    await assert.rejects(apply(35), /saldo/);
    await assert.rejects(
      db.exec("update lotes_bioinsumo set cantidad_disponible=400"),
      /permission/,
    );
    await assert.rejects(db.exec("delete from aplicaciones"), /permission/);
    await db.exec(
      "update ciclos_cultivo set estado_ciclo='FINALIZADO' where id_ciclo=1",
    );
    await assert.rejects(apply(1), /Ciclo/);
    await db.exec(
      "update ciclos_cultivo set estado_ciclo='ACTIVO' where id_ciclo=1",
    );
    await apply(34);
    assert.equal(
      await val("select estado_batch from lotes_bioinsumo"),
      "AGOTADO",
    );
    await db.exec(
      "insert into lotes_bioinsumo(id_finca,id_bioinsumo,codigo_batch,fecha_preparacion,fecha_disponible,cantidad_producida) values(1,1,'X',current_date,current_date+2,10)",
    );
    assert.equal(
      await val(
        "select estado_batch from lotes_bioinsumo where codigo_batch='X'",
      ),
      "FERMENTANDO",
    );
    await assert.rejects(
      db.exec(
        "update lotes_bioinsumo set estado_batch='MADURO_DISPONIBLE' where codigo_batch='X'",
      ),
      /permitido/,
    );
    await db.exec("set demo.uid='00000000-0000-0000-0000-000000000002'");
    assert.equal(await val("select count(*)::int from fincas"), 0);
    await assert.rejects(
      db.exec(
        "insert into lotes(id_finca,codigo_lote,nombre,area_m2) values (1,'X','X',1)",
      ),
      /foreign key/,
    );
    await db.exec("reset role; set role anon");
    await assert.rejects(db.query("select * from fincas"), /permission/);
  } finally {
    await db.close();
  }
});
