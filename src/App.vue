<template>
  <v-app :data-theme="$andonMgc ? 'light' : null">
    <mg-sprite v-if="$andonMgc" />
    <JssGlobalLoader
      v-if="
        isJssLocation &&
        !isLoginRoute &&
        getIsLoading &&
        getLoaderVariant === 'jss-global'
      "
      :is-loading="getIsLoading"
      :title="getLoadingTitle"
      :subtitle="getLoadingSubtitle"
      :progress="getLoadingProgress"
      logo-theme="dark"
      :should-animate-logo="getShouldAnimateLogo"
    />

    <NavigationToInterface v-if="isAuthenticated && showContainer" />

    <SideBar v-if="width > 1200 && showSideBar" />

    <v-main class="text-center">
      <v-container v-if="showContainer" fluid>
        <transition name="fade" mode="out-in">
          <router-view />
        </transition>
      </v-container>

      <transition v-else name="fade" mode="out-in">
        <router-view />
      </transition>
    </v-main>

    <div
      v-if="showContainer"
      class="app-version-badge"
      title="Версия приложения"
      @click="showAllReleases = true"
    >
      v{{ appVersion }}
    </div>

    <UpdateInformerDialog v-if="!isLoginRoute" />
    <AllReleasesDialog v-model="showAllReleases" />
    <AppNotifications />
    <button v-if="demoMode" class="demo-reset" :class="{ 'mg-btn andon-control': $andonMgc }" type="button" @click="resetDemo">
      Сбросить демоданные
    </button>
  </v-app>
</template>

<script>
import JssGlobalLoader from "@/components/LoaderGromalJss/JssGlobalLoader.vue";
import NavigationToInterface from "@/components/general-ui/NavigationToInterface.vue";
import SideBar from "@/components/general-ui/SideBar.vue";
import UpdateInformerDialog from "@/components/general-ui/UpdateInformerDialog.vue";
import AppNotifications from "@/components/general-ui/AppNotifications.vue";
// Откат к прежнему виду - поменять этот импорт обратно на
// "@/components/general-ui/AllReleasesDialog.vue" (файл не удалён, лежит рядом).
import AllReleasesDialog from "@/components/general-ui/AllReleasesDialogGlass.vue";
import { mapGetters } from "vuex";
import { BASE_LOCATION, DEMO_MODE } from "@/config/appEnv";

export default {
  name: "App",
  components: {
    JssGlobalLoader,
    NavigationToInterface,
    SideBar,
    UpdateInformerDialog,
    AllReleasesDialog,
    AppNotifications,
  },
  data() {
    return {
      width: 0,
      showAllReleases: false,
      demoMode: DEMO_MODE,
    };
  },
  methods: {
    async resetDemo() {
      const { resetDemoData } = await import('@/mock-data/demoApi');
      resetDemoData();
      window.location.assign('/');
    },
  },
  created() {
    const onResize = () => (this.width = window.innerWidth);
    onResize();
    window.addEventListener("resize", onResize);
    this.$on("hook:beforeDestroy", () =>
      window.removeEventListener("resize", onResize),
    );
  },
  computed: {
    ...mapGetters("auth", ["isAuthenticated"]),
    ...mapGetters("systemLoader", [
      "getIsLoading",
      "getLoadingTitle",
      "getLoadingSubtitle",
      "getLoadingProgress",
      "getLoaderVariant",
      "getShouldAnimateLogo",
    ]),

    appVersion() {
      return localStorage.getItem("releaseVersion") || "…";
    },

    isLoginRoute() {
      return ["Login", "Login2"].includes(this.$route.name);
    },

    showContainer() {
      const excludedRoutes = [
        "ChoosenLayout",
        "CustomChoosenLayout",
        "LayoutInterface",
      ];
      return !excludedRoutes.includes(this.$route.name);
    },

    showSideBar() {
      return ![
        "ChoosenLayout",
        "CustomChoosenLayout",
        "LayoutInterface",
      ].includes(this.$route.name);
    },

    isJssLocation() {
      return BASE_LOCATION === "Jss";
    },
  },
};
</script>

<style scoped>
input::-webkit-outer-spin-button,
input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
input[type="number"] {
  -moz-appearance: textfield;
  appearance: textfield;
}

a {
  text-decoration: none;
}

.app-version-badge {
  position: fixed;
  right: 8px;
  bottom: 8px;
  z-index: 50;
  padding: 2px 10px;
  border-radius: 12px;
  background: rgba(0, 0, 0, 0.06);
  color: #718896;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
  transition: background-color 0.15s ease;
}

.app-version-badge:hover {
  background: rgba(0, 0, 0, 0.12);
}

.demo-reset {
  position: fixed;
  right: 8px;
  bottom: 34px;
  z-index: 49;
  padding: 4px 10px;
  border: 1px solid #9aaab4;
  border-radius: 6px;
  background: #fff;
  color: #364d5b;
  font-size: 12px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}
.fade-enter,
.fade-leave-to {
  opacity: 0;
}
</style>
