<script setup lang="ts">
import { onMounted, ref } from "vue";
import {
  admin,
  run,
  busy,
  authorizeExport,
  fincasDisponibles,
  type Row,
} from "../composables/store";
import { cloud } from "../lib/supabase";
import { pick } from "../lib/columns";
const rows = ref<Row[]>([]),
  from = ref(""),
  to = ref(""),
  farm = ref(0),
  event = ref(""),
  search = ref("");
const events = [
  "autorizar",
  "cambiar",
  "suspender",
  "reactivar",
  "revocar",
  "vincular",
  "ingreso",
  "exportar_aplicaciones",
  "exportar_bitacora",
  "exportar_suelos",
  "exportar_impresion",
  "exportar_auditoria",
];
const summary = (s: Row) =>
  s ? pick(s, "rol,estado,vence,invitacion_hasta") : null;
let filters = {};
function reload(next = false) {
  run(async () => {
    if (!next)
      filters = {
        p_desde: from.value ? from.value + "T00:00:00-06:00" : null,
        p_hasta: to.value
          ? new Date(
              Date.parse(to.value + "T00:00:00-06:00") + 86400000,
            ).toISOString()
          : null,
        p_finca: farm.value || null,
        p_evento: event.value || null,
        p_buscar: search.value.trim() || null,
      };
    const { data, error } = await cloud!.rpc("historial_seguridad", {
      ...filters,
      p_antes: next ? rows.value.at(-1)?.id : null,
    });
    if (error) throw error;
    rows.value = data.map((r: Row) => ({
      ...pick(
        r,
        "id,fecha,actor,cuenta_actor,sujeto,correo,finca,evento,resultado,motivo",
      ),
      anterior: summary(r.anterior),
      posterior: summary(r.posterior),
    }));
  });
}
function download() {
  run(async () => {
    await authorizeExport("auditoria", 0);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(rows.value, null, 2)], {
        type: "application/json",
      }),
    );
    a.download = "seguridad.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}
defineExpose({ reload });
onMounted(() => reload());
</script>
<template>
  <section v-if="admin" class="card">
    <form class="grid gap-3 md:grid-cols-3" @submit.prevent="reload()">
      <label>Desde<input type="date" v-model="from" /></label
      ><label>Hasta<input type="date" v-model="to" /></label>
      <label>Correo o UUID<input v-model="search" maxlength="254" /></label>
      <label
        >Finca<select v-model="farm">
          <option :value="0">Todas</option>
          <option
            v-for="f in fincasDisponibles"
            :key="f.id_finca"
            :value="f.id_finca"
          >
            {{ f.nombre }}
          </option>
        </select></label
      >
      <label
        >Evento<select v-model="event">
          <option value="">Todos</option>
          <option v-for="e in events" :key="e">{{ e }}</option>
        </select></label
      >
      <button :disabled="busy">Aplicar filtros</button>
    </form>
    <p class="my-3">Fechas de Costa Rica · Hasta 50 eventos por página</p>
    <button :disabled="busy || !rows.length" @click="download">
      Descargar página JSON
    </button>
    <p v-if="!busy && !rows.length">Sin resultados</p>
    <article class="line break-all" v-for="r in rows" :key="r.id">
      <b
        >{{ r.evento }} · {{ r.resultado }} ·
        {{
          new Date(r.fecha).toLocaleString("es-CR", {
            timeZone: "America/Costa_Rica",
          })
        }}</b
      >
      <p>
        {{ r.cuenta_actor || r.actor }} → {{ r.correo || r.sujeto || "—" }} ·
        Finca {{ r.finca || "—" }} · {{ r.motivo }}
      </p>
      <details>
        <summary>Comparar cambios</summary>
        <p>Antes · {{ r.anterior || "—" }}</p>
        <p>Después · {{ r.posterior || "—" }}</p>
      </details>
    </article>
    <button v-if="rows.length === 50" :disabled="busy" @click="reload(true)">
      Más antiguos
    </button>
  </section>
</template>
