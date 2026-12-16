import { createApp } from "vue";
import App from "./App.vue";
import { router } from "./router";
import { run, init } from "./composables/store";
import "./assets/main.css";
async function mount() {
  await run(init);
  createApp(App).use(router).mount("#app");
}
mount();
