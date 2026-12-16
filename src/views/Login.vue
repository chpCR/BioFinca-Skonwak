<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { cloud, googleAvailable } from "../lib/supabase";
const google = ref(false);
onMounted(async () => {
  google.value = await googleAvailable();
});
import { loginDemo, run, busy } from "../composables/store";
import { Sprout } from "lucide-vue-next";
const router = useRouter(),
  email = ref(""),
  password = ref(""),
  note = ref("");
function login(mode: string) {
  run(async () => {
    note.value = "";
    if (
      mode === "demo" ||
      (email.value === "demo@biofinca.local" &&
        password.value === "DemoAgro2024!" &&
        mode === "email")
    ) {
      await loginDemo();
      await router.replace("/dashboard");
      return;
    }
    if (!cloud) throw Error("Falta configurar Supabase en el entorno.");
    if (mode === "google" && !google.value) return;
    const redirectTo = location.origin + "/dashboard";
    const credentials = { email: email.value.trim(), password: password.value };
    const result =
      mode === "google"
        ? await cloud.auth.signInWithOAuth({
            provider: "google",
            options: { redirectTo },
          })
        : mode === "new"
          ? await cloud.auth.signUp({
              ...credentials,
              options: { emailRedirectTo: redirectTo },
            })
          : await cloud.auth.signInWithPassword(credentials);
    if (result.error) throw result.error;
    if (mode === "new")
      note.value = "Revisá tu correo para confirmar la cuenta antes de entrar.";
    if (mode === "email") location.replace("/dashboard");
  });
}
</script>
<template>
  <main class="login">
    <form class="card grid gap-4" @submit.prevent="login('email')">
      <Sprout :size="40" />
      <h1>BioFinca Skönwak</h1>
      <p>Gestión agroforestal · Talamanca, Costa Rica</p>
      <label
        >Correo electrónico<input
          required
          type="email"
          autocomplete="username"
          v-model="email"
      /></label>
      <label
        >Contraseña<input
          required
          type="password"
          minlength="8"
          autocomplete="current-password"
          v-model="password"
      /></label>
      <button :disabled="busy">Iniciar sesión</button>
      <button type="button" class="soft" :disabled="busy" @click="login('new')">
        Crear cuenta con correo
      </button>
      <button
        type="button"
        class="soft"
        :disabled="busy || !google"
        @click="login('google')"
      >
        {{ google ? "Entrar con Google" : "Google pendiente de configuración" }}
      </button>
      <p role="status">{{ note }}</p>
      <hr />
      <button type="button" :disabled="busy" @click="login('demo')">
        {{ busy ? "Cargando…" : "Entrar como usuario demo" }}
      </button>
      <small
        >Demo temporal · demo@biofinca.local / DemoAgro2024!<br />Los cambios se
        descartan al salir o recargar.</small
      >
    </form>
  </main>
</template>
