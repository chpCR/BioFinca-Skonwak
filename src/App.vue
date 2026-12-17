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
          demo ? "Demo temporal" : viewer ? "Solo consulta" : "Administración"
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
      <RouterView v-if="loaded" :key="$route.fullPath" v-slot="{ Component }"
        ><component :is="Component" ref="view"
      /></RouterView>
    </main>
  </div>
  <RouterView v-else />
</template>
