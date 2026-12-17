<script setup lang="ts">
import { Aviso } from "../lib/errors";
import { ref, computed, onMounted, reactive } from "vue";
import {
  pk,
  fincaActual,
  find,
  run,
  save,
  refresh,
  busy,
  today,
  type Row,
  money,
  error,
} from "../composables/store";
import { options, label, fields, names, unit } from "../composables/fields";
const props = defineProps<{ table: string; record: Row }>();
const emit = defineEmits(["close", "saved"]);
const t = props.table,
  id = props.record[pk[t]];
const dialog = ref<HTMLDialogElement>();
const r = reactive<Row>({
  id_finca: fincaActual.value || undefined,
  costo_materiales_crc: 0,
  costo_labor_crc: 0,
  profundidad_cm: 20,
  estado_ciclo: "ACTIVO",
  tipo_registro: "COSECHA",
  estado: t === "fincas" ? "ACTIVA" : "ACTIVO",
  ...props.record,
});
const defs = computed(() =>
  (id && t === "ciclos_cultivo"
    ? "fecha_cosecha_estimada? densidad_siembra? estado_ciclo"
    : id && t === "lotes_bioinsumo"
      ? "notas_fermentacion?"
      : fields[t]
  )
    .split(" ")
    .map((v) => ({ k: v.replace("?", ""), required: !v.endsWith("?") }))
    .filter(({ k }) => {
      if (id && k === "id_finca") return false;
      if (
        id &&
        t === "recetas_bioinsumo" &&
        !["nombre_receta", "precauciones"].includes(k)
      )
        return false;
      if (["cantidad_cosechada_kg", "calidad", "destino"].includes(k))
        return r.tipo_registro === "COSECHA";
      if (k === "incidencia_plaga")
        return r.tipo_registro === "PLAGA_ENFERMEDAD";
      return true;
    }),
);
for (const { k, required } of defs.value)
  if (k.startsWith("fecha_") && required && !r[k]) r[k] = today();
const batch = computed(() => find("lotes_bioinsumo", r.id_batch));
const type = (k: string) =>
  k.startsWith("fecha_")
    ? "date"
    : /^(rendimiento_base|area_|cantidad_|costo_|porcentaje_|dias_|profundidad_|dosis_|volumen_|valor_numerico)/.test(
          k,
        )
      ? "number"
      : "text";
function submit() {
  run(async () => {
    const row: Row = {};
    for (const { k, required } of defs.value) {
      const v = typeof r[k] === "string" ? r[k].trim() : r[k];
      if (required && (v == null || v === ""))
        throw new Aviso("Completá " + label(k));
      row[k] = v === "" || v == null ? null : v;
    }
    if (
      t === "detalle_parametros_suelo" &&
      row.parametro.toLowerCase() === "ph" &&
      (row.valor_numerico == null ||
        row.valor_numerico < 0 ||
        row.valor_numerico > 14)
    )
      throw new Aviso("El pH debe estar entre 0 y 14.");
    if (t === "bioinsumos") row.es_preparado_propio = false;
    if (
      t === "detalle_parametros_suelo" &&
      row.valor_numerico == null &&
      !row.valor_cualitativo
    )
      throw new Aviso("Ingresá al menos un valor.");
    if (
      t === "aplicaciones" &&
      (!batch.value ||
        row.dosis_aplicada > Number(batch.value.cantidad_disponible))
    )
      throw new Aviso("Saldo insuficiente.");
    if (t === "recetas_bioinsumo" && !id) {
      if (row.rendimiento_base <= 0)
        throw new Aviso("El contenido debe ser positivo.");
      Object.assign(row, {
        dosis_recomendada: "Consultar etiqueta del proveedor",
        protocolo_pasos: "Ficha comercial",
      });
    }
    if (t === "receta_plagas_objetivo" && !id)
      Object.assign(row, {
        id_receta: r.id_receta,
        nivel_eficacia_esperado: null,
      });
    await save(t, row, id);
    emit("saved");
    await refresh();
  });
}
onMounted(() => {
  error.value = "";
  dialog.value?.showModal();
});
</script>
<template>
  <dialog ref="dialog" @cancel.prevent="emit('close')">
    <form @submit.prevent="submit">
      <div class="flex justify-between items-center">
        <h2>{{ names[t] }} · {{ id ? "Editar" : "Nuevo registro" }}</h2>
        <button class="soft" type="button" @click="emit('close')">
          Cerrar
        </button>
      </div>
      <div class="grid gap-4 sm:grid-cols-2 my-5">
        <label v-for="{ k, required } in defs" :key="k"
          >{{ label(k) }} {{ required ? "*" : "" }}
          <select
            v-if="options(k, t, r)"
            v-model="r[k]"
            :required="required"
            @change="
              k === 'id_finca'
                ? (r.id_lote = null)
                : k === 'id_ciclo'
                  ? (r.id_batch = null)
                  : k === 'id_bioinsumo'
                    ? (r.id_receta = null)
                    : null
            "
          >
            <option :value="undefined">
              {{
                options(k, t, r)?.length
                  ? "Seleccioná"
                  : "Sin opciones disponibles"
              }}
            </option>
            <option v-if="!required" :value="null">Sin asignar</option>
            <option v-for="[v, name] in options(k, t, r)" :key="v" :value="v">
              {{ name }}
            </option>
          </select>
          <input
            v-else
            v-model="r[k]"
            :type="type(k)"
            :required="required"
            :list="k === 'parametro' ? 'params' : undefined"
            :step="
              k === 'valor_numerico'
                ? 0.001
                : k === 'profundidad_cm' || k === 'dias_ciclo_estimado'
                  ? 1
                  : 0.01
            "
            :min="
              type(k) === 'number' && k !== 'valor_numerico' ? 0 : undefined
            "
            :max="
              k === 'porcentaje_cobertura_arborea'
                ? 100
                : k === 'dosis_aplicada'
                  ? batch?.cantidad_disponible
                  : undefined
            "
          />
        </label>
      </div>
      <datalist id="params">
        <option
          v-for="p in [
            'pH',
            'CE',
            'CIC',
            'Materia orgánica',
            'N',
            'P',
            'K',
            'Ca',
            'Mg',
            'S',
            'Biomasa',
            'Respiración microbiana',
            'Micorrizas',
            'Hongos/bacterias',
            'Nematodos',
            'Cromatografía de Pfeiffer',
          ]"
          :key="p"
        >
          {{ p }}
        </option>
      </datalist>
      <p v-if="t === 'aplicaciones' && batch">
        Retiro en {{ unit(batch) }} · Costo
        {{
          money(
            ((+batch.costo_materiales_crc + +batch.costo_labor_crc) *
              (r.dosis_aplicada || 0)) /
              batch.cantidad_producida,
          )
        }}. El registro es definitivo.
      </p>
      <p v-if="r.area_m2">{{ r.area_m2 / 10000 }} ha</p>
      <p v-if="error" role="alert" class="text-red-800">{{ error }}</p>
      <button :disabled="busy">
        {{ busy ? "Guardando…" : "Guardar registro" }}
      </button>
    </form>
  </dialog>
</template>
