import { ref, reactive } from "vue";
import { cloud } from "../lib/supabase";
import type { PGlite } from "@electric-sql/pglite";
export const pk: Record<string, string> = {
  analisis_suelo: "id_analisis",
  aplicaciones: "id_aplicacion",
  bioinsumos: "id_bioinsumo",
  ciclos_cultivo: "id_ciclo",
  cosechas_eventos: "id_evento",
  cultivos: "id_cultivo",
  detalle_parametros_suelo: "id_parametro_suelo",
  fincas: "id_finca",
  lotes: "id_lote",
  lotes_bioinsumo: "id_batch",
  receta_ingredientes: "id_detalle_receta",
  receta_plagas_objetivo: "id_receta_plaga",
  recetas_bioinsumo: "id_receta",
};
export type Row = Record<string, any>;
export const data = reactive<Record<string, Row[]>>(
  Object.fromEntries(Object.keys(pk).map((k) => [k, []])),
);
export const user = ref(""),
  demo = ref(false),
  error = ref(""),
  busy = ref(false),
  loaded = ref(false);
export const viewer = ref(false);
export const admin = ref(false);
type Permiso = { id_finca: number; rol: "administrador_finca" | "consulta" };
export const fincasDisponibles = ref<Row[]>([]);
export const fincaActual = ref(0);
export const permisos = ref<Permiso[]>([]);
let records: Record<string, Row[]> = {};
export function seleccionarFinca(id: number) {
  if (
    !admin.value &&
    !demo.value &&
    !permisos.value.some((p) => p.id_finca === id)
  )
    return;
  fincaActual.value = id;
  viewer.value =
    !admin.value &&
    !demo.value &&
    permisos.value.find((p) => p.id_finca === id)?.rol !==
      "administrador_finca";
  for (const table of Object.keys(pk)) {
    data[table] = records[table].filter(
      (r) => !id || r.id_finca == null || r.id_finca === id,
    );
  }
}
let local: PGlite | undefined;
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Costa_Rica" }).format(
    new Date(),
  );
export const money = (n: number) =>
  new Intl.NumberFormat("es-CR", { style: "currency", currency: "CRC" }).format(
    n,
  );
export const find = (t: string, id: unknown) =>
  data[t].find((r) => r[pk[t]] == id);
export async function run(fn: () => Promise<void>) {
  if (busy.value) return;
  busy.value = true;
  error.value = "";
  try {
    await fn();
  } catch (e: any) {
    error.value = e.message || String(e);
  } finally {
    busy.value = false;
  }
}
export async function loginDemo() {
  local = await (await import("../lib/demo")).start();
  demo.value = true;
  user.value = "Demo local";
  await refresh();
}
export async function init() {
  if (!cloud) return;
  cloud.auth.onAuthStateChange((event, session) => {
    if (
      user.value &&
      !demo.value &&
      (event === "SIGNED_OUT" ||
        (session?.user.email && session.user.email !== user.value))
    )
      location.replace("/login");
  });
  const {
    data: { session },
  } = await cloud.auth.getSession();
  if (session) {
    const result = await cloud.rpc("acceso_skonwak");
    if (
      result.error ||
      !["admin", "administrador_finca", "consulta"].includes(result.data)
    ) {
      await cloud.auth.signOut({ scope: "local" });
      throw Error(
        result.error
          ? "Acceso pendiente de activar en Supabase. Podés usar la demo."
          : "Cuenta sin acceso a las fincas.",
      );
    }
    viewer.value = result.data === "consulta";
    admin.value = result.data === "admin";
    user.value = session.user.email || "Cuenta";
    await refresh();
  }
}
export async function logout() {
  if (!demo.value) await cloud?.auth.signOut({ scope: "local" });
  location.replace("/login");
}
let revision = 0;
export async function refresh() {
  const current = ++revision;
  let grants: Permiso[] = [];
  if (!local && user.value) {
    const result = await cloud!.rpc("acceso_skonwak");
    if (result.error) throw result.error;
    if (!result.data || admin.value !== (result.data === "admin")) {
      admin.value = false;
      loaded.value = false;
      await logout();
      return;
    }
    if (!admin.value) {
      const response = await cloud!.rpc("mis_fincas");
      if (response.error) throw response.error;
      grants = response.data;
    }
  }
  const pairs = await Promise.all(
    Object.entries(pk).map(async ([t, id]) => {
      if (local) {
        const { rows } = await local.query<Row>(
          "select to_jsonb(t) as value from " +
            t +
            " t order by " +
            id +
            " desc",
        );
        return [t, rows.map((r) => r.value)];
      }
      const all: Row[] = [];
      for (let offset = 0; ; offset += 500) {
        const { data: rows, error } = await cloud!
          .from(t)
          .select("*")
          .order(id, { ascending: false })
          .range(offset, offset + 499);
        if (error) throw error;
        all.push(...rows);
        if (rows.length < 500) break;
      }
      return [t, all];
    }),
  );
  if (current === revision) {
    records = Object.fromEntries(pairs);
    permisos.value = grants;
    fincasDisponibles.value = records.fincas;
    const selected = records.fincas.some(
      (f) => f.id_finca === fincaActual.value,
    )
      ? fincaActual.value
      : 0;
    const id =
      admin.value || demo.value
        ? selected
        : selected || records.fincas[0]?.id_finca;
    if (!admin.value && !demo.value && !grants.some((p) => p.id_finca === id)) {
      loaded.value = false;
      await logout();
      return;
    }
    seleccionarFinca(id);
    loaded.value = true;
  }
}
export async function save(t: string, row: Row, id?: number) {
  if (viewer.value) throw Error("Cuenta de consulta");
  if (!Object.hasOwn(pk, t)) throw Error("Tabla inválida");
  if (!local && !id && fincaActual.value && t !== "fincas")
    row = { ...row, id_finca: fincaActual.value };
  if (local) {
    const keys = Object.keys(row);
    if (keys.some((k) => !/^[a-z_0-9]+$/.test(k)))
      throw Error("Campo inválido");
    const vals = Object.values(row);
    const args = keys.map((_, i) => "$" + (i + 1));
    const sql = id
      ? "update " +
        t +
        " set " +
        keys.map((k, i) => k + "=" + args[i]).join(",") +
        " where " +
        pk[t] +
        "=$" +
        vals.push(id)
      : "insert into " +
        t +
        " (" +
        keys.join(",") +
        ") values (" +
        args.join(",") +
        ")";
    await local.query(sql, vals);
  } else {
    const q = cloud!.from(t);
    const { error } = await (id ? q.update(row).eq(pk[t], id) : q.insert(row))
      .select(pk[t])
      .single();
    if (error) throw error;
  }
}
