<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { UserPlus, ShieldCheck } from "lucide-vue-next";
import { cloud } from "../lib/supabase";
import { admin, busy, run, error } from "../composables/store";
type Account = {
  correo: string;
  rol: "admin" | "consulta";
  activo: boolean;
  verificado: boolean;
};
type Action = "autorizar" | "suspender" | "reactivar";
const rows = ref<Account[]>([]),
  email = ref(""),
  search = ref(""),
  filter = ref(""),
  notice = ref(""),
  ready = ref(false);
const state = (a: Account) =>
  !a.activo ? "Suspendido" : a.verificado ? "Activo" : "Pendiente";
const visible = computed(() =>
  rows.value.filter(
    (a) =>
      a.correo.includes(search.value.toLowerCase().trim()) &&
      (!filter.value || state(a) === filter.value),
  ),
);
async function load() {
  if (!admin.value || !cloud) return;
  const result = await cloud.rpc("usuarios_skonwak");
  if (result.error) throw result.error;
  rows.value = result.data;
  ready.value = true;
}
function reload() {
  run(load);
}
defineExpose({ reload });
onMounted(reload);
function change(action: Action, mail: string) {
  const correo = mail.trim().toLowerCase();
  const title = {
    autorizar: "Autorizar la consulta de ambas fincas",
    suspender: "Suspender el acceso",
    reactivar: "Reactivar la consulta de ambas fincas",
  }[action];
  if (!admin.value || !ready.value || !confirm(title + " para " + correo + "?"))
    return;
  run(async () => {
    notice.value = "";
    const result = await cloud!.rpc("gestionar_acceso", {
      p_correo: correo,
      p_accion: action,
    });
    if (result.error) throw result.error;
    notice.value =
      correo +
      " · " +
      {
        autorizar: "Consulta autorizada",
        reactivar: "Acceso reactivado",
        suspender: "Acceso suspendido",
      }[action];
    if (action === "autorizar") {
      email.value = "";
      search.value = "";
    }
    filter.value = "";
    await load();
  });
}
</script>
<template>
  <template v-if="admin">
    <section class="card">
      <h2 class="flex items-center gap-2">
        <UserPlus :size="20" />Autorizar consulta
      </h2>
      <p>
        La cuenta podrá consultar las dos fincas y los catálogos compartidos al
        verificar su correo e iniciar sesión. No se envía una invitación.
      </p>
      <form
        class="mt-4 flex flex-wrap items-end gap-3"
        @submit.prevent="change('autorizar', email)"
      >
        <label class="grow"
          >Correo electrónico<input
            type="email"
            required
            maxlength="254"
            placeholder="nombre@ejemplo.com"
            v-model.trim="email"
        /></label>
        <button :disabled="busy || !ready">Autorizar consulta</button>
      </form>
      <p role="status" class="mt-3 text-emerald-800">{{ notice }}</p>
    </section>
    <section class="card">
      <h2>Accesos registrados · {{ rows.length }}</h2>
      <div class="panels mb-5">
        <label
          >Buscar correo<input
            type="search"
            v-model="search"
            placeholder="Buscar por correo"
        /></label>
        <label
          >Estado<select v-model="filter">
            <option value="">Todos</option>
            <option>Activo</option>
            <option>Pendiente</option>
            <option>Suspendido</option>
          </select></label
        >
      </div>
      <p v-if="!ready">
        {{ error ? "No se pudo consultar la lista." : "Cargando usuarios…" }}
      </p>
      <p v-else-if="!visible.length">No hay coincidencias.</p>
      <article
        v-for="a in visible"
        :key="a.correo"
        class="line grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_9rem] items-center"
      >
        <div>
          <b>{{ a.correo }}</b>
          <p>
            {{ a.rol === "admin" ? "Administración" : "Solo consulta" }} ·
            {{ a.verificado ? "Correo verificado" : "Sin verificar" }}
          </p>
        </div>
        <span
          class="rounded-full px-3 py-1 text-sm w-fit"
          :class="
            !a.activo
              ? 'bg-red-50 text-red-800'
              : a.verificado
                ? 'bg-emerald-50 text-emerald-900'
                : 'bg-amber-50 text-amber-900'
          "
          >{{ state(a) }}</span
        >
        <p v-if="a.rol === 'admin'" class="flex items-center gap-1">
          <ShieldCheck :size="17" /> Protegida
        </p>
        <button
          v-else
          class="soft"
          :disabled="busy"
          @click="change(a.activo ? 'suspender' : 'reactivar', a.correo)"
        >
          {{ a.activo ? "Suspender" : "Reactivar" }}
        </button>
      </article>
    </section></template
  >
</template>
