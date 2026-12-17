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
    await db.exec(
      "reset role; set demo.uid='00000000-0000-0000-0000-000000000001'",
    );
    await run("supabase/roles_finca.sql");
    await db.exec("set role authenticated");
    const switchTo = (n) =>
      db.exec("set demo.uid='00000000-0000-0000-0000-00000000000" + n + "'");
    const grant = (email, f, role, action = "autorizar") =>
      db.query("select gestionar_acceso($1,$2,$3,$4)", [
        email,
        action,
        f,
        role,
      ]);
    const query = async (sql) => (await db.query(sql)).rows;
    assert.equal((await query("select * from fincas")).length, 3);
    await assert.rejects(grant(emails[0], 1, "consulta"), /protegida/);
    await assert.rejects(grant(emails[1], 1, "admin"), /inválido/);
    await grant(emails[1], 1, "administrador_finca", "cambiar");
    await grant("c@example.org", 1, "administrador_finca", "cambiar");
    await grant("d@example.org", 2, "consulta");
    await db.exec(
      "insert into lotes(id_finca,codigo_lote,nombre,area_m2) values(2,'C','C',15)",
    );
    await db.exec(
      "insert into cultivos(nombre_comun,id_finca) values('Reservado',2)",
    );
    await switchTo(2);
    assert.equal((await query("select * from fincas")).length, 2);
    assert.equal((await query("select * from cultivos")).length, 1);
    await assert.rejects(list(), /Solo administración/);
    await assert.rejects(
      grant("x@example.org", 1, "consulta"),
      /Solo administración/,
    );
    await assert.rejects(
      db.exec(
        "insert into fincas(nombre,ubicacion,area_total_ha,responsable) values('X','Y',2,'Z')",
      ),
      /row-level/,
    );
    await assert.rejects(
      db.exec(
        "insert into lotes(id_finca,codigo_lote,nombre,area_m2) values(2,'Y','Y',100)",
      ),
      /permiso/,
    );
    assert.equal(
      (await query("update lotes set nombre='OK' returning id_lote")).length,
      1,
    );
    await db.exec(
      "insert into cultivos(nombre_comun,id_finca) values('Cacao',1)",
    );
    await assert.rejects(
      db.exec(
        "insert into ciclos_cultivo(id_lote,id_cultivo,fecha_siembra) values(1,1,current_date)",
      ),
      /otra finca/,
    );
    await assert.rejects(
      db.exec(
        "insert into ciclos_cultivo(id_lote,id_cultivo,fecha_siembra,id_finca) values(3,2,current_date,1)",
      ),
      /incorrecta/,
    );
    await db.exec(
      "insert into ciclos_cultivo(id_lote,id_cultivo,fecha_siembra) values(1,2,current_date)",
    );
    await db.exec(
      "insert into bioinsumos(nombre,categoria,unidad_medida,id_finca) values('Mineral','BIOINSUMO','L',1)",
    );
    await db.exec(
      "insert into lotes_bioinsumo(id_finca,id_bioinsumo,codigo_batch,fecha_preparacion,cantidad_producida) values(1,1,'Z',current_date,10)",
    );
    await db.exec(
      "insert into aplicaciones(id_ciclo,id_batch,dosis_aplicada,responsable) select id_ciclo,1,2,'Test' from ciclos_cultivo",
    );
    assert.equal(
      (await query("select cantidad_disponible from lotes_bioinsumo"))[0]
        .cantidad_disponible,
      "8.00",
    );
    await db.exec(
      "insert into analisis_suelo(id_finca,id_lote,fecha_muestreo,responsable_muestreo) values(1,1,current_date,'X'); insert into detalle_parametros_suelo(id_analisis,categoria,parametro,valor_numerico) values(1,'QUIMICO','pH',6)",
    );
    await switchTo(1);
    await grant(emails[1], 1, "administrador_finca", "suspender");
    await switchTo(2);
    assert.deepEqual(await query("select id_finca from fincas"), [
      { id_finca: 2 },
    ]);
    for (const t of [
      "aplicaciones",
      "ciclos_cultivo",
      "analisis_suelo",
      "detalle_parametros_suelo",
      "bioinsumos",
      "lotes_bioinsumo",
    ])
      assert.equal((await query("select * from " + t)).length, 0);
    await switchTo(1);
    await grant(emails[1], 1, "administrador_finca", "reactivar");
    assert.equal((await query("select * from aplicaciones")).length, 1);
    await db.exec("reset role");
    await run("supabase/seguridad_v2.sql");
    await db.exec("set role authenticated");
    const rpc = async (name) =>
      (await query("select public." + name + "() as rol"))[0].rol;
    assert.equal(await rpc("validar_ingreso"), "admin");
    await grant("e@example.org", 1, "consulta");
    await grant("e@example.org", 1, "administrador_finca", "cambiar");
    await grant("e@example.org", 1, "administrador_finca", "suspender");
    await grant("e@example.org", 1, "administrador_finca", "reactivar");
    const audit = () => query("select * from historial_seguridad()");
    assert.deepEqual(
      (await audit()).map((x) => x.evento),
      ["reactivar", "suspender", "cambiar", "autorizar"],
    );
    await assert.rejects(grant(emails[0], 1, "consulta"), /BF-002/);
    await assert.rejects(
      db.exec("delete from skonwak_privado.auditoria_seguridad"),
      /permission/,
    );
    await switchTo(2);
    assert.equal(await rpc("validar_ingreso"), "administrador_finca");
    await assert.rejects(audit(), /BF-002/);
    await assert.rejects(grant("e@example.org", 2, "consulta"), /BF-002/);
    assert.equal(
      (await query("select registrar_salida('suelos',1) as ok"))[0].ok,
      true,
    );
    assert.equal(
      (await query("select registrar_salida('suelos',3) as ok"))[0].ok,
      false,
    );
    await db.exec(
      "reset role;update auth.users set email='nuevo@example.org' where id=auth.uid();insert into auth.users(id,email,email_confirmed_at) values('00000000-0000-0000-0000-000000000003','b@example.org',now()),('00000000-0000-0000-0000-000000000004','e@example.org',null);set role authenticated",
    );
    assert.equal(await rpc("acceso_skonwak"), "administrador_finca");
    await switchTo(3);
    assert.equal(await rpc("validar_ingreso"), null);
    assert.equal((await query("select * from fincas")).length, 0);
    await switchTo(4);
    assert.equal(await rpc("validar_ingreso"), null);
    await db.exec(
      "reset role;update auth.users set email_confirmed_at=now() where id=auth.uid(); set role authenticated",
    );
    assert.equal(await rpc("validar_ingreso"), "administrador_finca");
    await switchTo(1);
    await grant("e@example.org", 1, "administrador_finca", "revocar");
    await switchTo(4);
    assert.equal(await rpc("validar_ingreso"), null);
    await switchTo(1);
    await db.exec(
      "reset role;update skonwak_privado.permisos set vence=now()-interval '1 day' where correo='b@example.org';set role authenticated",
    );
    await switchTo(2);
    assert.equal(await rpc("acceso_skonwak"), null);
    await switchTo(1);
    await grant("f@example.org", 2, "consulta");
    await db.exec(
      "reset role; update skonwak_privado.permisos set invitacion_hasta=now()-interval '1 hour' where correo='f@example.org'; insert into auth.users(id,email,email_confirmed_at) values('00000000-0000-0000-0000-000000000005','f@example.org',now()); set role authenticated",
    );
    await switchTo(5);
    assert.equal(await rpc("validar_ingreso"), null);
    await switchTo(1);
    assert.equal(
      (
        await query(
          "select estado from usuarios_skonwak() where correo='f@example.org'",
        )
      )[0].estado,
      "Vencido",
    );
    await db.exec("reset role");
    await run("supabase/columnas_publicas.sql");
    await db.exec("set role authenticated");
    await switchTo(1);
    await assert.rejects(query("select propietario from fincas"), /permission/);
    assert.equal((await query("select nombre from fincas")).length, 3);
    assert.equal(
      (
        await query(
          "select count(*)::int as n from information_schema.columns where table_schema='public' and column_name='propietario' and has_column_privilege('authenticated','public.'||table_name,column_name,'SELECT')",
        )
      )[0].n,
      0,
    );
    await db.exec("update fincas set nombre='Actualizada' where id_finca=1");
    await db.exec("set role anon");
    await assert.rejects(query("select validar_ingreso()"), /permission/);
  } finally {
    await db.close();
  }
});
