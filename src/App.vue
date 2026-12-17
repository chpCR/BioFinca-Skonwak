<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import {
  Sprout,
  LayoutDashboard,
  Trees,
  BookOpen,
  Warehouse,
  Droplets,
  NotebookText,
  Layers,
  LogOut,
  Menu,
  Printer,
  RefreshCw,
  Users,
} from "lucide-vue-next";
import { pages } from "./router";
import {
  lock,
  activity,
  expired,
  warning,
  partial,
  more,
  authorizeExport,
  demo,
  admin,
  user,
  error,
  busy,
  viewer,
  fincasDisponibles,
  fincaActual,
  seleccionarFinca,
  logout,
  refresh,
  run,
  loaded,
  today,
} from "./composables/store";
const open = ref(false),
  icons = [
    LayoutDashboard,
    Trees,
    BookOpen,
    Warehouse,
    Droplets,
    NotebookText,
    Layers,
  ];
const print = () =>
  run(async () => {
    await authorizeExport(
      "impresion",
      location.pathname.startsWith("/administracion/") ? 0 : fincaActual.value,
    );
    window.print();
  });
const view = ref<{ reload?: () => void }>();
function updateView() {
  if (view.value?.reload) view.value.reload();
  else run(refresh);
}
let timer: number,
  ticks = 0;
function resume(event?: Event) {
  if (!user.value || demo.value) return;
  lock();
  if (
    event?.type !== "pagehide" &&
    event?.type !== "offline" &&
    !document.hidden &&
    navigator.onLine &&
    !expired()
  )
    refresh().catch(
      () => (error.value = "BF-005 · No se pudo validar la sesión."),
    );
}
function touch() {
  activity();
}
onMounted(() => {
  document.addEventListener("visibilitychange", resume);
  for (const e of ["online", "offline", "pagehide", "pageshow"])
    window.addEventListener(e, resume);
  for (const e of ["pointerdown", "keydown", "wheel"])
    window.addEventListener(e, touch);
  timer = window.setInterval(() => {
    if (
      !user.value ||
      demo.value ||
      expired() ||
      document.hidden ||
      !navigator.onLine
    )
      return;
    if (++ticks >= 30) {
      ticks = 0;
      void refresh().catch(
        () => (error.value = "BF-005 · No se pudo validar la sesión."),
      );
    }
  }, 1000);
});
onUnmounted(() => {
  clearInterval(timer);
  document.removeEventListener("visibilitychange", resume);
  for (const e of ["online", "offline", "pagehide", "pageshow"])
    window.removeEventListener(e, resume);
  for (const e of ["pointerdown", "keydown", "wheel"])
    window.removeEventListener(e, touch);
});
</script>
<template>
  <div v-if="error" role="alert" class="alert" @click="error = ''">
    {{ error }} ×
  </div>
  <section v-if="user && !loaded" class="card">
    <h2>Sesión bloqueada</h2>
    <p>
      Validando conexión y permisos. Los cambios sin guardar se descartan al
      ocultar la pestaña.
    </p>
    <button @click="resume">Reintentar</button>
    <button @click="logout">Salir</button>
  </section>
  <div v-else-if="user" class="layout">
    <section
      v-if="warning > 0"
      role="alertdialog"
      class="fixed inset-0 z-50 bg-white p-8"
    >
      La sesión vence en {{ warning }} segundos.
      <button @click="activity(true)">Continuar</button>
    </section>
    <aside :class="{ open }">
      <div class="brand"><Sprout /> BioFinca <strong>Skönwak</strong></div>
      <small>GESTIÓN AGROFORESTAL</small>
      <nav>
        <RouterLink
          v-for="(name, key, i) in pages"
          :key="key"
          :to="'/' + key"
          @click="open = false"
          ><component :is="icons[i]" :size="19" />{{ name }}</RouterLink
        >
        <div v-if="admin" class="mt-4 border-t border-gray-200 pt-4">
          <small>ADMINISTRACIÓN</small>
          <RouterLink to="/administracion/usuarios" @click="open = false"
            ><Users :size="19" />Usuarios</RouterLink
          >
          <RouterLink to="/administracion/seguridad" @click="open = false"
            ><NotebookText :size="19" />Bitácora de seguridad</RouterLink
          >
        </div>
      </nav>
      <footer>
        <p>{{ user }}</p>
        <small>{{
          demo
            ? "Demo temporal"
            : admin
              ? "Administrador general"
              : viewer
                ? "Consulta por finca"
                : "Administrador de finca"
        }}</small><button class="soft" @click="logout">
          <LogOut :size="16" /> Salir
        </button>
      </footer>
    </aside>
    <div
      v-if="open"
      class="veil fixed inset-0 bg-black/20 z-10"
      @click="open = false"
    ></div>
    <main class="workspace">
      <header>
        <button class="soft mobile" aria-label="Menú" @click="open = true">
          <Menu />
        </button>
        <div class="grow">
          <small
            >{{ demo ? "DEMO LOCAL" : "BIOFINCA SKÖNWAK" }} ·
            {{ today() }}</small
          >
          <h1>
            {{
              $route.name === "usuarios"
                ? "Administración de usuarios"
                : $route.name === "seguridad"
                  ? "Bitácora de seguridad"
                  : pages[String($route.name)]
            }}
          </h1>
        </div>
        <button
          class="soft"
          aria-label="Actualizar"
          :disabled="busy"
          @click="updateView"
        >
          <RefreshCw :size="18" />
        </button>
        <button class="soft" aria-label="Imprimir informe" @click="print">
          <Printer :size="18" />
        </button>
      </header>
      <p v-if="demo" class="notice">
        Datos de ejemplo · Los cambios se descartan al recargar o salir.
      </p>
      <div
        v-if="loaded && !demo && !$route.path.startsWith('/administracion/')"
        class="flex items-end flex-wrap gap-3"
      >
        <label class="grow"
          >Finca de trabajo<select
            :disabled="busy"
            :value="fincaActual"
            @change="
              seleccionarFinca(
                Number(($event.target as HTMLSelectElement).value),
              );
              $router.replace($route.path);
            "
          >
            <option v-if="admin" :value="0">Todas las fincas</option>
            <option
              v-for="f in fincasDisponibles"
              :key="f.id_finca"
              :value="f.id_finca"
            >
              {{ f.nombre }} · #{{ f.id_finca }}
            </option>
          </select></label
        >
        <p class="soft rounded-lg p-3">
          {{
            admin
              ? "Administrador general"
              : viewer
                ? "Solo consulta"
                : "Administrador de finca"
          }}
        </p>
      </div>
      <p
        class="notice"
        v-if="partial && !$route.path.startsWith('/administracion/')"
      >
        Historial parcial. Los totales e informes solo incluyen los registros
        cargados. <button :disabled="busy" @click="more">Cargar 100 más</button>
      </p>
      <RouterView
        v-if="loaded"
        :key="$route.fullPath + ':' + fincaActual + ':' + viewer"
        v-slot="{ Component }"
        ><component :is="Component" ref="view"
      /></RouterView>
    </main>
  </div>
  <RouterView v-else />
</template>
