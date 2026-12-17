import { createRouter, createWebHistory } from "vue-router";
import { user, admin } from "../composables/store";
import Login from "../views/Login.vue";
import Workspace from "../views/Workspace.vue";
export const pages: Record<string, string> = {
  dashboard: "Resumen general",
  fincas: "Fincas y parcelas",
  recetas: "Biblioteca de recetas",
  biofabrica: "Biofábrica",
  aplicaciones: "Aplicaciones",
  bitacora: "Bitácora",
  suelos: "Análisis de suelos",
};
export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/login", component: Login },
    {
      path: "/administracion/usuarios",
      name: "usuarios",
      component: () => import("../views/Usuarios.vue"),
    },
    {
      path: "/administracion/seguridad",
      name: "seguridad",
      component: () => import("../views/Auditoria.vue"),
    },
    ...Object.keys(pages).map((name) => ({
      name,
      path: "/" + name,
      component: Workspace,
    })),
    { path: "/:pathMatch(.*)*", redirect: "/dashboard" },
  ],
});
router.beforeEach((to) =>
  !user.value && to.path != "/login"
    ? "/login"
    : (to.path.startsWith("/administracion/") && !admin.value) ||
        (user.value && to.path === "/login")
      ? "/dashboard"
      : true,
);
