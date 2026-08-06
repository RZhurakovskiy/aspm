<template>
  <div>
    <button
      class="burger-button"
      :class="{ 'burger-button-open': isPinned }"
      type="button"
      @click.stop="toggleSidebar"
    >
      <span class="burger-line" />
      <span class="burger-line" />
      <span class="burger-line" />
    </button>

    <div class="sidebar" :class="{ 'sidebar-open': isPinned }">
      <div class="sidebar-content">
        <div class="box-top mb-5">
          <v-img :src="getStaticPath('/icon-project/rectangle.png')"></v-img>
        </div>

        <div
          class="mb-5"
          v-for="(item, index) in sidebarItems"
          :key="item.id || index"
        >
          <v-tooltip
            :content-class="itemStates[index]?.opacityCas || 'opacity-off'"
            right
            :nudge-left="itemStates[index]?.tooltipPosition || 0"
            color="#2D2D2D"
          >
            <template v-slot:activator="{ on, attrs }">
              <v-btn icon v-bind="attrs" v-on="on" @click="handleClick(item)">
                <v-img
                  v-if="item.image"
                  class="cursor-pointer"
                  max-width="30"
                  max-height="30"
                  :src="getStaticPath(item.image)"
                  @mouseenter="changePosition(index, 10, 'opacity-on')"
                  @mouseleave="changePosition(index, 0, 'opacity-off')"
                ></v-img>
              </v-btn>
            </template>
            <span>{{ item.title }}</span>
          </v-tooltip>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import axios from "axios";
import { httpServer } from "@/api/httpClient";
import { BASE_DOMAIN, SIDEBAR_API_URL, BASE_LOCATION } from "@/config/appEnv";
import { defaultLoginRouteName } from "@/router";

export default {
  data() {
    return {
      isPinned: false,
      sidebarItems: [],
      itemStates: [],
    };
  },

  computed: {
    baseDomain() {
      return BASE_DOMAIN || window.location.hostname;
    },
    sidebarApiUrl() {
      return SIDEBAR_API_URL;
    },
  },

  mounted() {
    this.fetchSidebarData();
  },

  methods: {
    async fetchSidebarData() {
      try {
        const response = await axios.get(this.sidebarApiUrl, {
          withCredentials: false,
          headers: {
            "Location-Web": BASE_LOCATION || "Jss",
            Accept: "application/json, text/plain, */*",
          },
        });

        this.sidebarItems = response.data.data || [];

        this.itemStates = this.sidebarItems.map(() => ({
          tooltipPosition: 0,
          opacityCas: "opacity-off",
        }));
      } catch (error) {
        console.error(error);
      }
    },

    getStaticPath(fileName) {
      if (!fileName || fileName.trim() === "") {
        return null;
      }
      return fileName;
    },

    toggleSidebar() {
      this.isPinned = !this.isPinned;
    },

    changePosition(index, position, opacityClass) {
      if (this.itemStates[index]) {
        this.itemStates[index].tooltipPosition = position;
        this.itemStates[index].opacityCas = opacityClass;
      }
    },

    handleClick(item) {
      if (item.link === "/logout") {
        this.logOut();
        return;
      }

      let finalUrl = item.link;

      if (!finalUrl.startsWith("http") && finalUrl !== "/") {
        const prefix = item.link.replace(/^\//, "");
        finalUrl = `https://${prefix}.${this.baseDomain}`;
      }

      window.location.href = finalUrl;
    },

    logOut() {
      httpServer
        .post("/auth/logout")
        .then(() => this.$router.push({ name: defaultLoginRouteName }))
        .catch((err) => {
          if (err.response?.status === 401)
            this.$router.push({ name: defaultLoginRouteName });
          console.error(err);
        });
    },
  },
};
</script>

<style scoped>
.cursor-pointer {
  cursor: pointer;
}
.opacity-on {
  opacity: 0.9;
}
.opacity-off {
  opacity: 0.7;
}
.box-top {
  height: 120px;
  width: 150%;
}
.sidebar {
  width: 5px;
  top: 0;
  position: fixed;
  height: 100%;
  transition: width 0.3s ease, background-color 0.3s ease;
  background-color: #2d2d2d;
  overflow: hidden;
  z-index: 9000;
}
.sidebar-content {
  width: 50px;
}
.sidebar:hover,
.sidebar-open {
  width: 50px;
  background-color: white;
}
.burger-button {
  position: absolute;
  /* Центр по вертикали в компактном баре NavigationToInterface.vue
     (высота 52px): (52px - 38px) / 2 = 7px. */
  top: 7px;
  left: 15px;
  width: 38px;
  height: 38px;
  border: none;
  background: transparent;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  outline: none;
}
.burger-line {
  width: 18px;
  height: 2px;
  border-radius: 2px;
  background-color: #ffffff;
  transition: transform 0.25s ease, opacity 0.25s ease;
}
.burger-button-open .burger-line:nth-child(1) {
  transform: translateY(6px) rotate(45deg);
}
.burger-button-open .burger-line:nth-child(2) {
  opacity: 0;
}
.burger-button-open .burger-line:nth-child(3) {
  transform: translateY(-6px) rotate(-45deg);
}
</style>
