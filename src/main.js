/**
 * main.js
 *
 * Bootstraps Vuetify and other plugins then mounts the App`
 */

// Plugins
import { registerPlugins } from "@/plugins";

// Components
import App from "./App.vue";

// Composables
import { createApp } from "vue";

import "./assets/tailwind.css";
import "./assets/mobile.css";
import "./services/echo";
import { reloadOnce } from "./services/appReload";

// O Vite dispara este evento quando um arquivo JS/CSS carregado sob demanda
// não existe mais (ex.: deploy novo). Recarrega para pegar a versão atual.
window.addEventListener("vite:preloadError", (event) => {
  event.preventDefault();
  reloadOnce();
});

const app = createApp(App);

registerPlugins(app);

app.mount("#app");
