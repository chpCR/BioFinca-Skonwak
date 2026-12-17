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
const print = () => window.print();
const view = ref<{ reload?: () => void }>();
function updateView() {
  if (view.value?.reload) view.value.reload();
  else run(refresh);
}
let timer: number;
onMounted(
  () =>
    (timer = window.setInterval(() => {
      if (user.value && !demo.value && !document.hidden && !busy.value)
        refresh().catch((e) => (error.value = e.message));
    }, 30000)),
);
onUnmounted(() => clearInterval(timer));
</script>
<template>
  <div v-if="error" role="alert" class="alert" @click="error = ''">
    {{ error }} ×
  </div>
  <div v-if="user" class="layout">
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
        v-if="loaded && !demo && $route.name !== 'usuarios'"
        class="flex items-end flex-wrap gap-3"
      >
        <label class="grow"
          >Finca de trabajo<select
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
