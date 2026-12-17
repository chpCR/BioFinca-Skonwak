import { safeError } from "../lib/errors";
import { columns } from "../lib/columns";
import { ref, reactive } from "vue";
import { cloud, closeSession } from "../lib/supabase";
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
function applyFarm(id: number) {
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
    error.value = safeError(e);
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
      !leaving &&
      !demo.value &&
      (event === "SIGNED_OUT" ||
        (session && session.user.id !== identity) ||
        (session?.user.email && session.user.email !== user.value))
    ) {
      lock();
      location.replace("/login");
    }
  });
  const {
    data: { session },
  } = await cloud.auth.getSession();
  if (session) {
    identity = session.user.id;
    const result = await cloud.rpc("validar_ingreso");
    if (
      result.error ||
      !["admin", "administrador_finca", "consulta"].includes(result.data)
    ) {
      await closeSession();
      throw result.error || Error("BF-002");
    }
    viewer.value = result.data === "consulta";
    admin.value = result.data === "admin";
    user.value = session.user.email || "Cuenta";
    activity();
    await refresh();
  }
}
let identity = "";
export const warning = ref(0),
  partial = ref(false);
let limit = 100;
export function lock() {
  if (local) return;
  revision++;
  loaded.value = false;
  records = {};
  for (const t in pk) data[t] = [];
  permisos.value = [];
  fincasDisponibles.value = [];
}
const key = () => "bf:last:" + identity;
export function activity(force = false) {
  if (!identity || demo.value) return;
  if (sessionStorage.getItem(key()) && expired()) return;
  if (force || !warning.value) {
    sessionStorage.setItem(key(), String(Date.now()));
    warning.value = 0;
  }
}
let leaving = false;
export function expired() {
  if (!identity || demo.value) return false;
  const minutes = Number(
    admin.value
      ? import.meta.env.VITE_IDLE_ADMIN
      : import.meta.env.VITE_IDLE_USER,
  );
  const remaining = Math.ceil(
    ((minutes >= 3 ? minutes : admin.value ? 15 : 30) * 60000 -
      Date.now() +
      Number(sessionStorage.getItem(key()) || Date.now())) /
      1000,
  );
  warning.value = remaining <= 120 ? remaining : 0;
  if (remaining > 0) return false;
  void logout();
  return true;
}
export async function logout() {
  if (leaving) return;
  leaving = true;
  lock();
  sessionStorage.removeItem(key());
  try {
    if (!demo.value) await closeSession();
  } finally {
    location.replace("/login");
  }
}
let revision = 0;
export function seleccionarFinca(id: number) {
  if (busy.value) return;
  limit = 100;
  lock();
  fincaActual.value = id;
  void run(refresh);
}
export function more() {
  limit += 100;
  void run(refresh);
}
export async function authorizeExport(type: string, farm = fincaActual.value) {
  if (local) return;
  const token = revision;
  if (!loaded.value || expired()) throw Error("BF-001");
  const res = await cloud!.rpc("registrar_salida", {
    p_tipo: type,
    p_finca: farm || null,
  });
  if (res.error || res.data !== true || revision !== token || expired()) {
    lock();
    throw Error("BF-002");
  }
}
export async function refresh(): Promise<void> {
  if (leaving || (!local && (!user.value || document.hidden || expired())))
    return;
  const token = revision + 1;
  const timer = window.setTimeout(() => {
    if (token === revision) {
      lock();
      error.value = safeError(Error("BF-005"));
    }
  }, 20000);
  try {
    await fetchData();
  } catch (e) {
    if (token === revision) lock();
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
async function fetchData(): Promise<void> {
  const current = ++revision;
  let grants: Permiso[] = [];
  if (!local && user.value) {
    const result = await cloud!.rpc("acceso_skonwak");
    if (result.error) throw result.error;
    if (current !== revision) return;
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
  if (current !== revision) return;
  const requested = fincaActual.value;
  const scope = admin.value
    ? requested
    : grants.find((g) => g.id_finca === requested)?.id_finca ||
      grants[0]?.id_finca;
  if (!local && !admin.value && !scope) return logout();
  if (
    !local &&
    loaded.value &&
    (scope !== requested ||
      (!admin.value &&
        viewer.value !==
          (grants.find((g) => g.id_finca === scope)?.rol === "consulta")))
  ) {
    lock();
    return refresh();
  }
  let truncated = false;
  const pairs = await Promise.all(
    Object.entries(pk)
      .filter(([t]) => local || t !== "detalle_parametros_suelo")
      .map(async ([t, id]) => {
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
          const history = [
            "aplicaciones",
            "cosechas_eventos",
            "analisis_suelo",
          ].includes(t);
          const size = history ? Math.min(500, limit + 1 - offset) : 500;
          let q = cloud!.from(t).select(columns[t]);
          if (scope && t !== "fincas")
            q = [
              "cultivos",
              "bioinsumos",
              "recetas_bioinsumo",
              "receta_ingredientes",
              "receta_plagas_objetivo",
            ].includes(t)
              ? q.or("id_finca.is.null,id_finca.eq." + scope)
              : q.eq("id_finca", scope);
          const { data: rows, error } = await q
            .order(id, { ascending: false })
            .range(offset, offset + size - 1);
          if (error) throw error;
          if (current !== revision) return [t, []];
          all.push(...rows);
          if (history && all.length > limit) {
            all.pop();
            truncated = true;
            break;
          }
          if (rows.length < size) break;
        }
        return [t, all];
      }),
  );
  if (!local && current === revision) {
    const ids = Object.fromEntries(pairs).analisis_suelo.map(
      (r: Row) => r.id_analisis,
    );
    const t = "detalle_parametros_suelo",
      details: Row[] = [];
    for (let i = 0; i < ids.length; i += 50) {
      for (let start = 0; current === revision; start += 500) {
        const { data: rows, error } = await cloud!
          .from(t)
          .select(columns[t])
          .in("id_analisis", ids.slice(i, i + 50))
          .order(pk[t])
          .range(start, start + 499);
        if (error) throw error;
        details.push(...rows);
        if (rows.length < 500) break;
      }
    }
    pairs.push([t, details]);
  }
  if (current === revision && !expired()) {
    partial.value = truncated;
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
    if (scope && !id) {
      fincaActual.value = 0;
      lock();
      throw Error("BF-003");
    }
    applyFarm(id);
    loaded.value = true;
  }
}
export async function save(t: string, row: Row, id?: number) {
  if (!loaded.value || expired() || viewer.value) throw Error("BF-002");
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
    if (error) throw error.code ? error : Error("BF-008");
  }
}
