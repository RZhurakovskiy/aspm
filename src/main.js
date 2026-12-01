// main.js

// Полифиллы
if (!Object.hasOwn) {
  Object.hasOwn = function (obj, prop) {
    return Object.prototype.hasOwnProperty.call(obj, prop);
  };
}

if (!globalThis.structuredClone) {
  globalThis.structuredClone = (value) => JSON.parse(JSON.stringify(value));
}

import "@mdi/font/css/materialdesignicons.min.css";
import Vue from "vue";
import App from "./App.vue";
import vuetify from "./plugins/vuetify";
import router from "./router";
import store from "./store";
import "./styles/global.css";

import { httpServer, httpServerBlob } from "@/api/httpClient";
import { setupResponseInterceptor } from "@/api/interceptors";
import { startTokenExpirationCheck } from "@/auth/tokenExpiration";
import { setupPlugins } from "@/plugins";
import { initNetworkMonitoring } from "@/utils/networkMonitor";
import { connectWebSocket } from "@/utils/websocket";
import { BASE_LOCATION, DEMO_MODE } from "@/config/appEnv";
import { installMgcDemo } from "@andon-ui";

document.title =
  BASE_LOCATION === "Bor"
    ? "ASPM - простои + дефекты"
    : "ПК - Простои и дефекты";

const faviconHref =
  BASE_LOCATION === "Jss"
    ? `${process.env.BASE_URL || "/"}favicon_jss.ico`
    : `${process.env.BASE_URL || "/"}favicon.ico`;

const faviconLink =
  document.querySelector("link[rel='icon']") || document.createElement("link");

faviconLink.setAttribute("rel", "icon");
faviconLink.setAttribute("href", faviconHref);

if (!faviconLink.parentNode) {
  document.head.appendChild(faviconLink);
}

setupPlugins();

setupResponseInterceptor(httpServer);
setupResponseInterceptor(httpServerBlob);

Vue.config.productionTip = false;
Vue.prototype.$andonMgc = process.env.VUE_APP_ANDON_MGC === '1';
installMgcDemo(Vue);

function mountApp() {
  new Vue({ router, store, vuetify, render: (h) => h(App) }).$mount("#app");
}

if (DEMO_MODE) {
  import('@/mock-data/demoApi').then(({ installDemoApi }) => {
    installDemoApi(Vue);
    mountApp();
  });
} else {
  initNetworkMonitoring();
  startTokenExpirationCheck();
  connectWebSocket(Vue, 'browser');
  mountApp();
}
