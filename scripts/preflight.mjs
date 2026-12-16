import { loadEnv } from "vite";
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = loadEnv(
  "production",
  process.cwd(),
);
if (
  !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) ||
  !key?.startsWith("sb_publishable_")
)
  throw Error("Configurá URL y clave publicable de Supabase en Netlify.");
const tables =
  "fincas lotes cultivos ciclos_cultivo bioinsumos recetas_bioinsumo receta_ingredientes receta_plagas_objetivo lotes_bioinsumo aplicaciones cosechas_eventos analisis_suelo detalle_parametros_suelo".split(
    " ",
  );
async function request(path, method = "GET") {
  return fetch(url + path, {
    headers: { apikey: key },
    method,
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
}
const auth = await request("/auth/v1/settings");
if (!auth.ok) throw Error("No se pudo validar Supabase Auth.");
const settings = await auth.json();
if (settings.mailer_autoconfirm !== false || !settings.external.email)
  throw Error("Se requiere confirmación por correo.");
if (!settings.external.google) console.warn("Proveedor Google inactivo.");
for (const table of tables) {
  const response = await request(
    "/rest/v1/" + table + "?select=*&limit=0",
    "HEAD",
  );
  if (![401, 403].includes(response.status))
    throw Error(
      "Publicación detenida. Falta validar permisos de " +
        table +
        " (HTTP " +
        response.status +
        ").",
    );
}
console.log("Las 13 tablas rechazan la consulta anónima.");
