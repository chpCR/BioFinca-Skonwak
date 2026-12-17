<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute } from "vue-router";
import {
  data as d,
  find,
  demo,
  viewer,
  admin,
  fincaActual,
  run,
  save,
  refresh,
  today,
  money,
  type Row,
  busy,
} from "../composables/store";
import { cycle, unit, names, label } from "../composables/fields";
import Ficha from "../components/Ficha.vue";
import Editor from "../components/Editor.vue";
import { Plus, ArrowUpRight, MapPin } from "lucide-vue-next";
import { reportRow } from "../lib/columns";
import { authorizeExport, partial } from "../composables/store";
async function report() {
  await authorizeExport(page, fincaActual.value || Number(farm.value) || 0);
  const rows =
    page === "suelos"
      ? samples.value.map((s) => ({ ...s, resultados: results(s) }))
      : history.value;
  const json = JSON.stringify(
    {
      origen: demo.value ? "DEMO" : "Supabase",
      fecha: new Date().toISOString(),
      seccion: page,
      finca: fincaActual.value || farm.value || null,
      parcela: lot.value || null,
      moneda: "CRC",
      parcial: partial.value,
      registros: rows.map(reportRow),
    },
    null,
    2,
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  a.download = "Skonwak-" + page + "-" + today() + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const route = useRoute(),
  page = String(route.name);
const modal = ref(""),
  record = ref<Row>({}),
  message = ref("");
function edit(t: string, row: Row = {}) {
  record.value = row;
  modal.value = t;
  message.value = "";
}
const actions: Record<string, string[]> = {
  recetas: ["bioinsumos", "recetas_bioinsumo"],
  fincas: ["fincas", "lotes", "cultivos", "ciclos_cultivo"],
  biofabrica: ["bioinsumos", "lotes_bioinsumo"],
  aplicaciones: ["aplicaciones"],
  bitacora: ["cosechas_eventos"],
  suelos: ["analisis_suelo", "detalle_parametros_suelo"],
};
const lot = ref(Number(route.query.lote) || 0),
  farm = ref(0),
  category = ref(""),
  filter = ref(""),
  param = ref("pH");
const crops = computed(() =>
  d.ciclos_cultivo.filter((c) => c.estado_ciclo === "ACTIVO"),
);
const active = computed(() => new Set(crops.value.map((c) => c.id_lote)).size);
const lots = computed(() =>
  d.lotes.filter(
    (r) =>
      (!farm.value || r.id_finca == farm.value) &&
      (!lot.value || r.id_lote == lot.value),
  ),
);
const chosen = (id: number) => lots.value.some((l) => l.id_lote == id);
const batches = computed(() =>
  d.lotes_bioinsumo.filter((b) => !farm.value || b.id_finca == farm.value),
);
const sum = (rows: Row[], k: string) =>
  rows.reduce((v, r) => v + Number(r[k] || 0), 0);
const amount = (status: string) =>
  sum(
    d.lotes_bioinsumo.filter(
      (b) =>
        b.estado_batch === status &&
        ["l", "litros", "litro"].includes(unit(b)?.toLowerCase()) &&
        (status !== "FERMENTANDO" ||
          find("bioinsumos", b.id_bioinsumo)?.categoria === "BIOFERMENTO"),
    ),
    "cantidad_disponible",
  );
const kpis = computed(() => [
  ["Parcelas activas", active.value],
  ["En proceso", amount("FERMENTANDO") + " L"],
  ["Listo para uso", amount("MADURO_DISPONIBLE") + " L"],
  [
    "Cosecha del mes",
    sum(
      d.cosechas_eventos.filter(
        (x) =>
          x.tipo_registro === "COSECHA" &&
          x.fecha_evento.slice(0, 7) === today().slice(0, 7),
      ),
      "cantidad_cosechada_kg",
    ) + " kg",
  ],
]);
const alerts = computed(() => [
  ...crops.value
    .filter(
      (c) =>
        c.fecha_cosecha_estimada &&
        Date.parse(c.fecha_cosecha_estimada) - Date.parse(today()) <=
          7 * 86400000,
    )
    .map((c) => cycle(c) + " · Cosecha prevista " + c.fecha_cosecha_estimada),
  ...d.lotes_bioinsumo
    .filter(
      (b) =>
        b.estado_batch === "FERMENTANDO" &&
        b.fecha_disponible &&
        b.fecha_disponible <= today(),
    )
    .map((b) => b.codigo_batch + " · Revisión pendiente"),
  ...d.lotes_bioinsumo
    .filter(
      (b) =>
        b.estado_batch === "MADURO_DISPONIBLE" &&
        b.cantidad_disponible <= b.cantidad_producida * 0.1,
    )
    .map((b) => b.codigo_batch + " · Saldo crítico (≤ 10 %)"),
]);
const history = computed(() =>
  [...d.aplicaciones, ...d.cosechas_eventos]
    .map((r: Row) => {
      const c = find("ciclos_cultivo", r.id_ciclo),
        b = find("lotes_bioinsumo", r.id_batch);
      return {
        ...r,
        date: r.fecha_aplicacion || r.fecha_evento,
        kind: r.tipo_registro || "APLICACIÓN",
        parcel: c?.id_lote,
        where: c ? cycle(c) : "—",
        detail: b
          ? [
              b.codigo_batch,
              r.dosis_aplicada + " " + unit(b),
              r.responsable,
              r.observaciones,
            ]
              .filter(Boolean)
              .join(" · ")
          : [
              r.descripcion,
              r.cantidad_cosechada_kg && r.cantidad_cosechada_kg + " kg",
              r.calidad,
              r.destino,
              r.incidencia_plaga,
            ]
              .filter(Boolean)
              .join(" · "),
      } as Row;
    })
    .filter(
      (r) =>
        chosen(r.parcel) &&
        (page !== "aplicaciones" || r.id_aplicacion) &&
        (page !== "dashboard" ||
          ["APLICACIÓN", "COSECHA", "PLAGA_ENFERMEDAD"].includes(r.kind)),
    )
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        b.created_at.localeCompare(a.created_at),
    ),
);
const samples = computed(() =>
  d.analisis_suelo
    .filter(
      (r) =>
        (!farm.value || r.id_finca == farm.value) &&
        (!lot.value || r.id_lote == lot.value),
    )
    .sort((a, b) => b.fecha_muestreo.localeCompare(a.fecha_muestreo)),
);
const results = (r: Row) =>
  d.detalle_parametros_suelo.filter((x) => x.id_analisis === r.id_analisis);
const series = computed(() =>
  samples.value.flatMap((s) =>
    results(s)
      .filter((x) => x.parametro === param.value && x.valor_numerico != null)
      .map((x) => ({ ...x, date: s.fecha_muestreo }) as Row),
  ),
);
const norm = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const recipes = computed(() =>
  d.recetas_bioinsumo.filter(
    (r) =>
      (!category.value || r.categoria === category.value) &&
      norm(
        [
          r.nombre_receta,
          find("bioinsumos", r.id_bioinsumo)?.nombre,
          ...d.receta_plagas_objetivo
            .filter((p) => p.id_receta === r.id_receta)
            .flatMap((p) => [p.plaga_o_patogeno, p.nombre_cientifico_plaga]),
        ].join(" "),
      ).includes(norm(filter.value)),
  ),
);
function transition(b: Row, state: string) {
  if (!confirm("¿Confirmás cambiar " + b.codigo_batch + " a " + state + "?"))
    return;
  run(async () => {
    await save("lotes_bioinsumo", { estado_batch: state }, b.id_batch);
    await refresh();
  });
}
</script>
<template>
  <div class="flex flex-wrap gap-2" v-if="!viewer && actions[page]">
    <button
      v-for="t in actions[page].filter((t) => t !== 'fincas' || admin || demo)"
      :key="t"
      @click="edit(t)"
    >
      <Plus :size="16" />{{ names[t] }}
    </button>
  </div>
  <button
    class="soft self-start"
    v-if="['bitacora', 'suelos', 'aplicaciones'].includes(page)"
    @click="run(report)"
  >
    Descargar informe JSON
  </button>
  <p role="status" v-if="message">{{ message }}</p>
  <div
    class="flex flex-wrap gap-3"
    v-if="
      !['dashboard', 'recetas'].includes(page) &&
      (demo || page !== 'biofabrica')
    "
  >
    <label v-if="demo"
      >Finca<select v-model="farm" @change="lot = 0">
        <option :value="0">Todas las fincas</option>
        <option v-for="x in d.fincas" :value="x.id_finca">
          {{ x.nombre }}
        </option>
      </select></label
    >
    <label v-if="page !== 'biofabrica'"
      >Parcela<select v-model="lot">
        <option :value="0">Todas las parcelas</option>
        <option
          v-for="x in d.lotes.filter((x) => !farm || x.id_finca == farm)"
          :value="x.id_lote"
        >
          {{ x.codigo_lote }} · {{ x.nombre }}
        </option>
      </select></label
    >
  </div>
  <template v-if="page === 'dashboard'">
    <section class="metrics">
      <article v-for="[name, n] in kpis" class="card">
        <p>{{ name }}</p>
        <strong>{{ n }}</strong>
      </article>
    </section>
    <div class="panels">
      <section class="card">
        <h2>Superficie en producción</h2>
        <div v-for="l in d.lotes" class="line">
          <RouterLink :to="'/bitacora?lote=' + l.id_lote"
            >{{ l.codigo_lote }} · {{ l.nombre }} ↗</RouterLink
          >
          <p>
            {{ l.area_m2 / 10000 }} ha · {{ l.porcentaje_cobertura_arborea }} %
            de cobertura arbórea
          </p>
          <progress
            max="100"
            :value="l.porcentaje_cobertura_arborea"
          ></progress>
        </div>
        <p v-if="!d.lotes.length">Registrá la primera parcela en Fincas.</p>
      </section>
      <section class="card">
        <h2>Alertas operativas</h2>
        <p v-for="a in alerts" class="line">{{ a }}</p>
        <p v-if="!alerts.length">
          Sin pendientes para los próximos siete días.
        </p>
      </section>
    </div>
  </template>
  <template v-if="page === 'fincas'">
    <div class="panels">
      <article
        class="card"
        v-for="f in d.fincas.filter((x) => !farm || x.id_finca == farm)"
      >
        <h2>{{ f.nombre }}</h2>
        <p>
          <MapPin class="inline" :size="16" /> {{ f.ubicacion }} ·
          {{ f.responsable }}
        </p>
        <p>
          {{
            sum(
              d.lotes.filter((x) => x.id_finca == f.id_finca),
              "area_m2",
            ) / 10000
          }}
          de {{ f.area_total_ha }} ha parceladas · {{ f.estado }}
        </p>
        <button v-if="!viewer" class="soft" @click="edit('fincas', f)">
          Editar finca
        </button>
      </article>
    </div>
    <section class="card" v-for="l in lots">
      <h2>{{ l.codigo_lote }} · {{ l.nombre }}</h2>
      <p>
        {{ l.area_m2 }} m² · {{ l.tipo_suelo }} · Cobertura
        {{ l.porcentaje_cobertura_arborea }} % · {{ l.etapa_sucesion }} ·
        {{ l.estrato_predominante }}
      </p>
      <div class="flex flex-wrap gap-3 items-center my-3">
        <button v-if="!viewer" class="soft" @click="edit('lotes', l)">
          Editar parcela</button
        ><RouterLink :to="'/bitacora?lote=' + l.id_lote">Historial ↗</RouterLink
        ><RouterLink :to="'/suelos?lote=' + l.id_lote">Suelos ↗</RouterLink>
      </div>
      <div
        class="line"
        v-for="c in d.ciclos_cultivo.filter((x) => x.id_lote === l.id_lote)"
      >
        <b>{{ cycle(c) }}</b> · {{ c.estado_ciclo }}
        <p>
          {{ find("cultivos", c.id_cultivo)?.estrato_ecologico }} ·
          {{ find("cultivos", c.id_cultivo)?.rol_sucesional }} · Cosecha
          {{ c.fecha_cosecha_estimada || "sin fecha" }}
        </p>
        <button class="soft" v-if="!viewer" @click="edit('ciclos_cultivo', c)">
          Gestionar ciclo
        </button>
      </div>
    </section>
    <section class="card">
      <h2>Catálogo de cultivos</h2>
      <p v-for="c in d.cultivos" class="line">
        {{ c.nombre_comun }} · {{ c.nombre_cientifico }} · {{ c.variedad }} ·
        {{ c.estrato_ecologico }} · {{ c.rol_sucesional }}
      </p>
    </section>
  </template>
  <template v-if="page === 'recetas'">
    <section class="card">
      <div class="panels">
        <label>Nombre o plaga<input type="search" v-model="filter" /></label
        ><label
          >Categoría<select v-model="category">
            <option value="">Todas</option>
            <option
              v-for="v in new Set(d.recetas_bioinsumo.map((x) => x.categoria))"
            >
              {{ v }}
            </option>
          </select></label
        >
      </div>
    </section>
    <Ficha v-for="r in recipes" :key="r.id_receta" :r="r" @edit="edit" />
    <p v-if="!recipes.length">Sin fichas para estos filtros.</p></template
  >
  <template v-if="page === 'biofabrica'">
    <section class="card" v-for="b in batches">
      <small>{{ b.estado_batch }}</small>
      <h2>
        {{ b.codigo_batch }} · {{ find("bioinsumos", b.id_bioinsumo)?.nombre }}
      </h2>
      <p>
        {{ b.cantidad_disponible }} de {{ b.cantidad_producida }}
        {{ unit(b) }} · Disponibilidad {{ b.fecha_disponible || "pendiente" }}
      </p>
      <progress
        :value="b.cantidad_disponible"
        :max="b.cantidad_producida"
      ></progress>
      <p>
        Costo total {{ money(+b.costo_materiales_crc + +b.costo_labor_crc) }} ·
        {{
          money(
            (+b.costo_materiales_crc + +b.costo_labor_crc) /
              b.cantidad_producida,
          )
        }}
        / {{ unit(b) }}
      </p>
      <p>{{ b.notas_fermentacion }}</p>
      <div class="flex flex-wrap gap-2" v-if="!viewer">
        <button class="soft" @click="edit('lotes_bioinsumo', b)">Notas</button>
        <button
          v-if="
            b.estado_batch === 'FERMENTANDO' &&
            b.fecha_disponible &&
            b.fecha_disponible <= today()
          "
          @click="transition(b, 'MADURO_DISPONIBLE')"
        >
          Confirmar disponibilidad
        </button>
        <button
          class="soft"
          v-if="['FERMENTANDO', 'MADURO_DISPONIBLE'].includes(b.estado_batch)"
          @click="transition(b, 'DESCARTADO')"
        >
          Descartar
        </button>
      </div>
    </section>
    <p v-if="!batches.length">Sin existencias registradas.</p></template
  >
  <section
    class="card"
    v-if="['dashboard', 'bitacora', 'aplicaciones'].includes(page)"
  >
    <h2>
      {{
        page === "dashboard"
          ? "Últimas 10 actividades"
          : page === "bitacora"
            ? "Historial agronómico"
            : "Registro de aplicaciones"
      }}
    </h2>
    <p v-if="page === 'aplicaciones'">
      Costo registrado · {{ money(sum(history, "costo_crc")) }}
    </p>
    <article
      class="line activity"
      v-for="h in history.slice(0, page === 'dashboard' ? 10 : history.length)"
    >
      <div>
        <small>{{ h.date }}</small><br /><b>{{
          label(h.kind.toLowerCase())
        }}</b>
      </div>
      <div>
        <RouterLink :to="'/bitacora?lote=' + h.parcel"
          >{{ h.where }} <ArrowUpRight class="inline" :size="15"
        /></RouterLink>
        <p>{{ h.detail }}</p>
      </div>
      <div v-if="h.costo_crc != null">
        {{ money(h.costo_crc) }}
        <p v-if="h.area_ha">{{ money(h.costo_crc / h.area_ha) }} / ha</p>
      </div>
    </article>
    <p v-if="!history.length">Sin registros para esta selección.</p>
  </section>
  <template v-if="page === 'suelos'">
    <section class="card">
      <h2>Evolución por parcela</h2>
      <label
        >Parámetro<select v-model="param">
          <option
            v-for="p in new Set(
              d.detalle_parametros_suelo.map((x) => x.parametro),
            )"
          >
            {{ p }}
          </option>
        </select></label
      >
      <p v-if="!lot">Elegí una parcela para comparar sus muestreos.</p>
      <template
        v-else-if="
          series.length > 1 && new Set(series.map((x) => x.unidad)).size === 1
        "
        ><div class="line" v-for="x in series.slice().reverse()">
          {{ x.date }} · {{ x.valor_numerico }} {{ x.unidad
          }}<progress
            v-if="x.valor_numerico >= 0"
            :value="x.valor_numerico"
            :max="Math.max(1, ...series.map((x) => +x.valor_numerico))"
          />
        </div>
        <p>
          Variación entre el primer y último muestreo ·
          {{
            Number(
              (
                series[0].valor_numerico - series.at(-1)!.valor_numerico
              ).toFixed(3),
            )
          }}
          {{ series[0].unidad }}
        </p>
        <RouterLink :to="'/bitacora?lote=' + lot"
          >Revisar intervenciones ↗</RouterLink
        ></template
      >
      <p v-else>Se requieren dos resultados numéricos con la misma unidad.</p>
    </section>
    <article class="card" v-for="s in samples">
      <small>MUESTRA #{{ s.id_analisis }} · {{ s.fecha_muestreo }}</small>
      <h2>
        {{ find("fincas", s.id_finca)?.nombre }} ·
        {{ find("lotes", s.id_lote)?.codigo_lote || "Toda la finca" }}
      </h2>
      <p>
        {{ s.profundidad_cm }} cm · {{ s.laboratorio }} ·
        {{ s.responsable_muestreo }} · {{ s.observaciones_generales }}
      </p>
      <p class="line" v-for="x in results(s)">
        {{ x.categoria }} · {{ x.parametro }} ·
        {{ x.valor_numerico ?? x.valor_cualitativo }} {{ x.unidad }} ·
        {{ x.interpretacion }}
      </p>
      <button
        v-if="!viewer"
        class="soft"
        @click="
          edit('detalle_parametros_suelo', { id_analisis: s.id_analisis })
        "
      >
        Agregar resultado
      </button>
    </article></template
  >
  <Editor
    v-if="modal"
    :table="modal"
    :record="record"
    @close="modal = ''"
    @saved="
      modal = '';
      message = 'Registro guardado.';
    "
  />
</template>
