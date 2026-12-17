<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { UserPlus, ShieldCheck } from "lucide-vue-next";
import { cloud } from "../lib/supabase";
import {
  admin,
  busy,
  run,
  error,
  fincasDisponibles as farms,
} from "../composables/store";
const names = {
  admin: "Administrador general",
  administrador_finca: "Administrador de finca",
  consulta: "Consulta por finca",
};
type Role = keyof typeof names;
type Account = {
  correo: string;
  cuenta_actual?: string;
  estado?: string;
  vence?: string;
  invitacion_hasta?: string;
  rol: Role;
  activo: boolean;
  verificado: boolean;
  id_finca: number | null;
};
const expiry = ref(""),
  reason = ref("Revisión de permisos");
type Action = "revocar" | "autorizar" | "suspender" | "reactivar" | "cambiar";
const rows = ref<Account[]>([]),
  email = ref(""),
  farm = ref(0),
  role = ref<Role>("consulta"),
  search = ref(""),
  filter = ref(""),
  byFarm = ref(0),
  byRole = ref(""),
  notice = ref(""),
  ready = ref(false);
const title = (id: number | null) =>
  id
    ? (farms.value.find((f) => f.id_finca === id)?.nombre || "Finca") +
      " · #" +
      id
    : "Todas las fincas";
const state = (a: Account) =>
  a.estado ||
  (!a.activo ? "Suspendido" : a.verificado ? "Activo" : "Pendiente");
const visible = computed(() =>
  rows.value.filter(
    (a) =>
      [a.correo, a.cuenta_actual].some((c) =>
        c?.toLowerCase().includes(search.value.toLowerCase().trim()),
      ) &&
      (!filter.value || state(a) === filter.value) &&
      (!byFarm.value || a.rol === "admin" || a.id_finca === byFarm.value) &&
      (!byRole.value || a.rol === byRole.value),
  ),
);
const otherRole = (a: Account) =>
  a.rol === "consulta" ? "administrador_finca" : "consulta";
async function load() {
  if (!admin.value || !cloud) return;
  ready.value = false;
  rows.value = [];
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
function change(action: Action, a?: Account) {
  const correo = (a?.correo ?? email.value).trim().toLowerCase();
  const id = a ? a.id_finca : farm.value;
  const next = a ? (action === "cambiar" ? otherRole(a) : a.rol) : role.value;
  if (!admin.value || !ready.value || !id || next === "admin") return;
  const verb = {
    revocar: "Revocar",
    autorizar: "Asignar",
    cambiar: "Cambiar a",
    suspender: "Suspender",
    reactivar: "Reactivar",
  }[action];
  if (
    !confirm(
      verb + " «" + names[next] + "» para " + correo + " en " + title(id) + "?",
    )
  )
    return;
  run(async () => {
    notice.value = "";
    const result = await cloud!.rpc("gestionar_acceso", {
      p_correo: correo,
      p_accion: action,
      p_finca: id,
      p_rol: next,
      p_motivo: reason.value,
      p_vence:
        action === "autorizar" && expiry.value
          ? expiry.value + "T23:59:59-06:00"
          : null,
    });
    if (result.error) throw result.error;
    notice.value =
      correo +
      " · " +
      title(id) +
      " · " +
      (action === "revocar"
        ? "Acceso revocado"
        : action === "suspender"
          ? "Acceso suspendido"
          : names[next]);
    if (action === "autorizar") {
      email.value = "";
      expiry.value = "";
      search.value = "";
      role.value = "consulta";
      byFarm.value = 0;
    }
    filter.value = "";
    byRole.value = "";
    await load();
  });
}
</script>
<template>
  <template v-if="admin">
    <section class="card">
      <h2 class="flex items-center gap-2">
        <UserPlus :size="20" />Asignar acceso por finca
      </h2>
      <p>
        Podés asignar varias cuentas a una finca y un rol diferente a la misma
        cuenta en cada finca. La persona debe iniciar sesión con su correo
        verificado. La asignación pendiente vence en siete días. No se envían
        correos.
      </p>
      <label
        >Motivo para la próxima acción<select v-model="reason">
          <option
            v-for="m in [
              'Alta',
              'Rotación',
              'Fin de contrato',
              'Revisión de permisos',
              'Seguridad',
            ]"
            :key="m"
          >
            {{ m }}
          </option>
        </select></label
      >
      <form
        class="grid gap-4 mt-4 md:grid-cols-2"
        @submit.prevent="change('autorizar')"
      >
        <label class="md:col-span-2"
          >Correo electrónico<input
            type="email"
            required
            maxlength="254"
            placeholder="nombre@ejemplo.com"
            v-model.trim="email"
        /></label>
        <label
          >Finca de destino<select v-model="farm" required>
            <option disabled :value="0">Elegí una finca</option>
            <option v-for="f in farms" :key="f.id_finca" :value="f.id_finca">
              {{ title(f.id_finca) }}
            </option>
          </select></label
        >
        <label
          >Rol a asignar<select v-model="role">
            <option value="consulta">Consulta por finca</option>
            <option value="administrador_finca">Administrador de finca</option>
          </select></label
        >
        <p>
          {{
            role === "consulta"
              ? "Puede ver los registros de la finca y sus lotes."
              : "Puede registrar y editar datos de esta finca y sus lotes. Solo la administración general gestiona usuarios y crea fincas."
          }}
        </p>
        <label
          >Último día de acceso (opcional, Costa Rica)<input
            type="date"
            v-model="expiry" /></label
        ><button class="self-end" :disabled="busy || !ready || !farm">
          Asignar acceso
        </button>
      </form>
      <p role="status" class="mt-3 text-emerald-800">{{ notice }}</p>
    </section>
    <section class="card">
      <h2>Permisos · {{ visible.length }} de {{ rows.length }}</h2>
      <div class="grid gap-3 sm:grid-cols-2 mb-5">
        <label
          >Buscar correo<input
            type="search"
            v-model="search"
            placeholder="Buscar por correo"
        /></label>
        <label
          >Filtrar por finca<select v-model="byFarm">
            <option :value="0">Todas</option>
            <option v-for="f in farms" :key="f.id_finca" :value="f.id_finca">
              {{ title(f.id_finca) }}
            </option>
          </select></label
        >
        <label
          >Filtrar por rol<select v-model="byRole">
            <option value="">Todos</option>
            <option v-for="(name, key) in names" :value="key">
              {{ name }}
            </option>
          </select></label
        >
        <label
          >Estado<select v-model="filter">
            <option value="">Todos</option>
            <option>Activo</option>
            <option>Pendiente</option>
            <option>Suspendido</option>
            <option>Revocado</option>
            <option>Vencido</option>
            <option>Sin identidad</option>
          </select></label
        >
      </div>
      <p v-if="!ready">
        {{ error ? "No se pudo consultar la lista." : "Cargando permisos…" }}
      </p>
      <p v-else-if="!visible.length">No hay coincidencias.</p>
      <article
        v-for="a in visible"
        :key="a.correo + ':' + a.id_finca"
        class="line flex flex-wrap items-center gap-3"
      >
        <div class="grow min-w-0">
          <b>{{ a.cuenta_actual || a.correo }}</b>
          <p v-if="a.cuenta_actual && a.cuenta_actual !== a.correo">
            Asignación original · {{ a.correo }}
          </p>
          <p v-if="a.vence">
            Vence el
            {{
              new Date(a.vence).toLocaleDateString("es-CR", {
                timeZone: "America/Costa_Rica",
              })
            }}
          </p>
          <p v-if="a.invitacion_hasta && state(a) === 'Pendiente'">
            Activar antes del
            {{ new Date(a.invitacion_hasta).toLocaleString("es-CR") }}
          </p>
          <p>{{ title(a.id_finca) }} · {{ names[a.rol] }}</p>
          <small>{{
            a.verificado ? "Correo verificado" : "Sin verificar"
          }}</small>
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
        <div v-else-if="state(a) !== 'Revocado'" class="flex gap-2 flex-wrap">
          <button class="soft" :disabled="busy" @click="change('revocar', a)">
            Revocar</button
          ><template v-if="!['Vencido', 'Sin identidad'].includes(state(a))">
            <button class="soft" :disabled="busy" @click="change('cambiar', a)">
              {{
                a.rol === "consulta"
                  ? "Hacer administrador de finca"
                  : "Pasar a consulta"
              }}
            </button>
            <button
              class="soft"
              :disabled="busy"
              @click="change(a.activo ? 'suspender' : 'reactivar', a)"
            >
              {{ a.activo ? "Suspender" : "Reactivar" }}
            </button></template
          >
        </div>
      </article>
    </section></template
  >
</template>
