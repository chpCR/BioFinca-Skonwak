import { readFileSync, writeFileSync } from "node:fs";
const read = (p) => readFileSync("supabase/" + p, "utf8");
const [admin, viewer] = JSON.parse(read("cuentas.local"));
if (
  ![admin, viewer].every((v) =>
    /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]+$/.test(v),
  ) ||
  admin === viewer
)
  throw Error("Se requieren dos cuentas distintas");
const acl = read("acceso.template.sql")
  .replaceAll("{{ADMIN}}", admin)
  .replaceAll("{{CONSULTA}}", viewer);
writeFileSync(
  "supabase/usuarios.local",
  read("usuarios.template.sql")
    .replaceAll("{{ADMIN}}", admin)
    .replaceAll("{{CONSULTA}}", viewer),
);
const sql = read("migrations/202612160001_integridad.sql");
if (!sql.trimEnd().endsWith("commit;")) throw Error("Transacción incompleta");
writeFileSync(
  "supabase/produccion.local",
  sql.replace(/commit;\s*$/, () => acl + "\ncommit;\n"),
);
console.log("Se preparó el SQL privado. No se ejecutó en Supabase.");
