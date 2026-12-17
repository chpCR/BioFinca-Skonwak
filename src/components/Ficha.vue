<script setup lang="ts">
import { computed, ref } from "vue";
import {
  data,
  find,
  money,
  viewer,
  admin,
  demo,
  type Row,
} from "../composables/store";
const props = defineProps<{ r: Row }>();
const emit = defineEmits<{ edit: [table: string, record: Row] }>();
const product = computed(() => find("bioinsumos", props.r.id_bioinsumo));
const targets = computed(() =>
  data.receta_plagas_objetivo.filter((p) => p.id_receta === props.r.id_receta),
);
const lots = computed(() =>
  data.lotes_bioinsumo.filter((b) => b.id_receta === props.r.id_receta),
);
const units = ref(1),
  price = ref(0);
const valid = computed(
  () =>
    Number.isSafeInteger(units.value) &&
    units.value > 0 &&
    Number.isFinite(price.value) &&
    price.value >= 0,
);
function stock() {
  emit("edit", "lotes_bioinsumo", {
    id_receta: props.r.id_receta,
    id_bioinsumo: props.r.id_bioinsumo,
    ...(props.r.protocolo_pasos === "Ficha comercial" &&
    valid.value &&
    props.r.unidad_rendimiento === product.value?.unidad_medida
      ? {
          cantidad_producida: Number(
            (units.value * props.r.rendimiento_base).toFixed(2),
          ),
          costo_materiales_crc: Number((units.value * price.value).toFixed(2)),
        }
      : {}),
  });
}
</script>
<template>
  <article class="card">
    <small>{{ r.categoria }} · FICHA #{{ r.id_receta }}</small>
    <h2>{{ r.nombre_receta }}</h2>
    <p>{{ product?.nombre }} · {{ product?.unidad_medida }}</p>
    <p v-if="product?.descripcion">{{ product.descripcion }}</p>
    <p v-if="r.precauciones">Precauciones · {{ r.precauciones }}</p>
    <div class="line mt-4" v-for="p in targets" :key="p.id_receta_plaga">
      {{ p.plaga_o_patogeno }} <i>{{ p.nombre_cientifico_plaga }}</i>
      <button
        v-if="!viewer && (admin || demo || r.id_finca)"
        class="soft"
        @click="emit('edit', 'receta_plagas_objetivo', p)"
      >
        Editar referencia
      </button>
    </div>
    <details class="line mt-4">
      <summary class="cursor-pointer">
        Lotes vinculados ({{ lots.length }})
      </summary>
      <p v-for="b in lots" :key="b.id_batch">
        {{ b.codigo_batch }} · {{ b.estado_batch }} ·
        {{ b.cantidad_disponible }} {{ product?.unidad_medida }} ·
        {{ money(+b.costo_materiales_crc + +b.costo_labor_crc) }}
      </p>
      <p v-if="!lots.length">Sin ingresos de inventario.</p>
    </details>
    <div v-if="r.protocolo_pasos === 'Ficha comercial'" class="line">
      <h3>
        Presupuesto de compra · {{ r.rendimiento_base }}
        {{ r.unidad_rendimiento }} por envase
      </h3>
      <div class="panels my-3">
        <label
          >Envases<input type="number" min="1" step="1" v-model.number="units"
        /></label>
        <label
          >Precio por envase (₡)<input
            type="number"
            min="0"
            step="0.01"
            v-model.number="price"
        /></label>
      </div>
      <p v-if="valid">
        Total · {{ Number((units * r.rendimiento_base).toFixed(2)) }}
        {{ r.unidad_rendimiento }} · {{ money(units * price) }}
      </p>
      <p v-else>Revisá la cantidad y el precio.</p>
      <p v-if="r.unidad_rendimiento !== product?.unidad_medida">
        Las unidades difieren. El inventario requiere la cantidad en
        {{ product?.unidad_medida }}.
      </p>
    </div>
    <div v-if="!viewer" class="flex flex-wrap gap-2">
      <button @click="stock" :disabled="!valid">Registrar existencias</button>
      <template v-if="admin || demo || r.id_finca">
        <button class="soft" @click="emit('edit', 'recetas_bioinsumo', r)">
          Editar ficha
        </button>
        <button
          class="soft"
          @click="
            emit('edit', 'receta_plagas_objetivo', { id_receta: r.id_receta })
          "
        >
          Agregar referencia
        </button>
      </template>
    </div>
  </article>
</template>
