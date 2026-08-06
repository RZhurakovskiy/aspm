<template>
  <v-card width="100%" class="text-subtitle-2" color="#2D2D2D">
    <v-container fluid>
      <v-row class="text-center font-weight-light d-flex align-center">
        <v-col cols="auto" class="flex-shrink-0">
          <img :width="logoWidth" :src="logoSrc" alt="Логотип" class="logo" />
        </v-col>
        <v-spacer></v-spacer>
        <v-col
          v-for="(menu, index) in navMenu"
          :key="index"
          v-show="menu.roles.includes(role)"
          @click="showMenu(index)"
          @mouseleave="hideMenu(index)"
          class="ml-2"
        >
          <v-row dense no-gutters>
            <v-col class="text-caption white--text cursor-pointer"
              >{{ menu.title }}
            </v-col>
          </v-row>
          <v-row dense no-gutters>
            <v-col>
              <v-sheet
                :color="isActive(menu.route) ? activeMenuColor : 'grey'"
                height="2px"
              ></v-sheet>
            </v-col>
          </v-row>
          <v-list
            v-show="activeMenuIndex === index"
            style="
              position: absolute;
              width: 23%;
              margin-left: -12px;
              z-index: 100;
            "
            class="mt-3"
            @mouseenter="showMenu(index)"
            @mouseleave="hideMenu(index)"
          >
            <v-list-item-group class="elevation-2">
              <v-list-item
                v-for="(item, itemIndex) in menu.items"
                :key="itemIndex"
                class="text-left"
              >
                <v-list-item-content
                  class="text-caption text-lowercase"
                  @click="navigateTo(item.route)"
                >
                  {{ item.label }}
                </v-list-item-content>
              </v-list-item>
            </v-list-item-group>
          </v-list>
        </v-col>

        <v-spacer></v-spacer>

        <v-col cols="auto">
          <div class="text-center mr-2">
            <v-menu offset-y>
              <template v-slot:activator="{ on, attrs }">
                <v-icon color="#fff" v-bind="attrs" v-on="on"
                  >mdi-account-box-outline</v-icon
                >
                <div
                  v-if="expiresIn"
                  class="text-caption white--text cursor-pointer"
                >
                  До истечения сессии: {{ formattedExpiresIn }}
                </div>
                <div
                  class="text-caption white--text cursor-pointer"
                  v-bind="attrs"
                  v-on="on"
                >
                  {{ fullname }}
                </div>
              </template>
              <v-list class="pa-2">
                <v-list-item>
                  <v-list-item-title
                    @click="logout"
                    text
                    color="blue"
                    class="cursor-pointer text-caption"
                    >сменить пользователя</v-list-item-title
                  >
                </v-list-item>
              </v-list>
            </v-menu>
          </div>
        </v-col>
      </v-row>
    </v-container>
  </v-card>
</template>

<script>
import { httpServer } from "@/api/httpClient";
import { mapState } from "vuex";
import { BASE_LOCATION } from "@/config/appEnv";
export default {
  data() {
    return {
      activeMenuIndex: null,
      remainingTime: 0,
      timerInterval: null,
      isHoverActive: false,
    };
  },
  methods: {
    startTimer() {
      this.timerInterval = setInterval(() => {
        if (this.remainingTime > 0) {
          this.remainingTime--;
        } else {
          this.stopTimer();
          this.logout();
        }
      }, 1000);
    },
    stopTimer() {
      if (this.timerInterval) {
        clearInterval(this.timerInterval);
        this.timerInterval = null;
      }
    },
    formatTime(seconds) {
      if (seconds <= 0) return "00:00:00";

      const h = Math.floor(seconds / 3600);
      const m = Math.floor((seconds % 3600) / 60);
      const s = seconds % 60;

      return `${String(h).padStart(2, "0")}:${String(m).padStart(
        2,
        "0"
      )}:${String(s).padStart(2, "0")}`;
    },
    isActive(routes) {
      return routes.some((route) => {
        if (typeof route === "string") {
          return (
            this.$route.path === route || this.$route.path.startsWith(route)
          );
        } else if (route instanceof RegExp) {
          return route.test(this.$route.path);
        }
        return false;
      });
    },
    navigateTo(route) {
      if (this.$route.path !== route) {
        this.$router.push(route).catch((err) => {
          if (err.name !== "NavigationDuplicated") {
            throw err;
          }
        });
      }

      this.activeMenuIndex = null;
    },
    logout() {
      httpServer
        .post("/auth/logout")
        .then(() => {
          this.$router.push("/");
        })
        .catch((err) => {
          console.error("Logout failed:", err);
        });
    },
    showMenu(index) {
      this.activeMenuIndex = index;
    },
    hideMenu() {
      setTimeout(() => {
        this.activeMenuIndex = null;
      }, 500);
    },
  },
  computed: {
    ...mapState("auth", ["role", "fullname", "expiresIn"]),
    formattedExpiresIn() {
      return this.formatTime(this.remainingTime);
    },
    isJssLocation() {
      return BASE_LOCATION === "Jss";
    },
    isLocation() {
      return BASE_LOCATION === "Bor";
    },
    logoSrc() {
      return this.isJssLocation
        ? "/PC-simple-defects-white.png"
        : "/icon-project/logo-aspm.png";
    },
    logoWidth() {
      return this.isJssLocation ? "240px" : "140px";
    },
    activeMenuColor() {
      return this.isJssLocation ? "#90BA87" : "red";
    },
    navMenu() {
      const reportsItems = [
        {
          label: "отчет по простоям",
          route: "/Report/",
        },
        {
          label: "отчет по наработкам",
          route: this.isLocation ? "/ProgressReport/" : "/ShiftReportProgress/",
        },
        {
          label: "Перечень действий по простоям",
          route: "/ListDowntimeActions/",
        },
      ];

      return [
        {
          title: "Рабочие места",
          roles: ["администратор", "менеджер", "сотрудник", "наблюдатель"],
          route: ["/LayoutsList/", "/LayoutsGroup/"],
          items: [
            {
              label: "Список информационных табло",
              route: "/LayoutsList/",
            },
            {
              label: "Список кастомных ИТ",
              route: "/LayoutsGroup/",
            },
          ],
        },
        {
          title: "Документация",
          roles: ["администратор", "менеджер", "наблюдатель", "сотрудник"],
          route: [
            "/TechnicalLists/",
            "/PackingInstructions/",
            "/TechnicalDrawingsBk/",
          ],
          items: [
            {
              label: "Тех. листы",
              route: "/TechnicalLists/",
            },
            {
              label: "Инструкция по упаковке",
              route: "/PackingInstructions/",
            },
            {
              label: "Входной контроль материалов",
              route: "/TechnicalDrawingsBk/",
            },
          ],
        },
        {
          title: "Отчеты",
          roles: ["администратор", "менеджер"],
          route: [
            "/Report/",
            this.isLocation ? "/ProgressReport/" : "/ShiftReportProgress/",
            "/ListDowntimeActions/",
          ],
          items: reportsItems,
        },
        {
          title: "Настройки",
          roles: ["администратор"],
          route: [
            "/NewUser/",
            "/DefectsAdministration/",
            "/AdministrationModelsArticles/",
            "/PersonalList/",
            "/SystemInformation/",
            "/LogInfo/",
            "/ShiftSchedule/",
          ],
          items: [
            {
              label: "Администрирование пользователей",
              route: "/NewUser/",
            },
            {
              label: "Администрирование дефектов",
              route: "/DefectsAdministration/",
            },
            {
              label: "Администрирование моделей и артиклей",
              route: "/AdministrationModelsArticles/",
            },
            {
              label: "Персонал",
              route: "/PersonalList/",
            },
            {
              label: "Системная информация",
              route: "/SystemInformation/",
            },
            {
              label: "Логирование",
              route: "/LogInfo/",
            },
            {
              label: "Управление сменами",
              route: "/ShiftSchedule/",
            },
          ],
        },
      ];
    },
  },
  mounted() {
    if (this.expiresIn) {
      const now = Date.now();
      this.remainingTime = Math.floor((this.expiresIn - now) / 1000);

      this.startTimer();
    }
  },
  beforeDestroy() {
    this.stopTimer();
  },
};
</script>

<style scoped>
.cursor-pointer {
  cursor: pointer;
}

.active-tab {
  background-color: #cbcbcb;
}

.inactive-tab {
  background-color: #e7e7e7;
}
/*
 * Раньше колонка лого была зафиксирована через `cols="1"` (~8% ширины контейнера), а сам
 * <img> рисовался шире через атрибут `:width` (140/240px) — реальный размер логотипа не
 * совпадал с шириной его же колонки. На широких экранах это было незаметно (разницу «съедали»
 * растягивающиеся `<v-spacer>` рядом), а на планшетах, где свободного места меньше, логотип
 * визуально наезжал на пункты меню. Раньше это лечилось искусственным сужением логотипа через
 * медиа-запросы (`width: 150px !important` и т.д.) — но это выглядело как отдельное
 * «мобильное» микроскопическое лого, а не как естественный масштаб. Правильное решение —
 * `cols="auto"` на колонке лого (см. `<template>`): колонка теперь равна реальной ширине
 * логотипа, поэтому оверлапа нет ни на каком экране, а сам логотип не пришлось уменьшать.
 */
.logo {
  margin-left: 60px;
  max-width: 100%;
  height: auto;
}
</style>
