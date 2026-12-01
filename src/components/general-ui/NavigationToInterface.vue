<template>
  <header class="app-nav" :style="{ '--active-accent': activeMenuColor }">
    <div class="app-nav__logo">
      <img
        :src="logoSrc"
        :style="{ maxWidth: logoWidth }"
        alt="Логотип"
        class="app-nav__logo-img"
      />
    </div>

    <nav class="app-nav__menu">
      <div
        v-for="menu in visibleNavMenu"
        :key="menu.title"
        class="app-nav__item"
        :data-dropdown-key="menu.title"
      >
        <button
          type="button"
          class="app-nav__item-trigger"
          :class="{ 'mg-btn andon-control': $andonMgc }"
          @click="toggleDropdown(menu.title)"
        >
          <span class="app-nav__item-title">{{ menu.title }}</span>
          <span
            class="app-nav__item-underline"
            :class="{
              'app-nav__item-underline--active': isActive(menu.route),
            }"
          ></span>
        </button>

        <div v-if="openDropdownKey === menu.title" class="app-nav__panel">
          <button
            v-for="(item, itemIndex) in menu.items"
            :key="itemIndex"
            type="button"
            class="app-nav__panel-item"
            :class="{ 'mg-btn andon-control': $andonMgc }"
            @click="onPanelItemClick(item)"
          >
            {{ item.label }}
          </button>
        </div>
      </div>
    </nav>

    <div class="app-nav__trailing">
      <div class="app-nav__account" data-dropdown-key="account">
        <button
          type="button"
          class="app-nav__account-trigger"
          @click="toggleDropdown('account')"
        >
          <i class="mdi mdi-account-box-outline app-nav__account-icon"></i>
          <span class="app-nav__account-info">
            <span v-if="expiresIn" class="app-nav__session-timer">
              До истечения сессии: {{ formattedExpiresIn }}
            </span>
            <span class="app-nav__account-name">{{ fullname }}</span>
          </span>
        </button>

        <div
          v-if="openDropdownKey === 'account'"
          class="app-nav__panel app-nav__panel--account"
        >
          <button type="button" class="app-nav__panel-item" @click="logout">
            сменить пользователя
          </button>
        </div>
      </div>

      <span v-if="!isDemoMode" class="app-nav__trailing-sep" aria-hidden="true"></span>

      <button
        v-if="!isDemoMode"
        type="button"
        class="app-nav__library"
        title="Библиотека инструкций"
        :class="{ 'app-nav__library--active': isLibraryActive }"
        @click="navigateTo('/InstructionLibrary/')"
      >
        <i
          class="mdi mdi-book-open-page-variant-outline app-nav__library-icon"
        ></i>
      </button>
    </div>
  </header>
</template>

<script>
import { httpServer } from "@/api/httpClient";
import { mapState } from "vuex";
import { BASE_LOCATION, DEMO_MODE } from "@/config/appEnv";

export default {
  data() {
    return {
      /** Ключ текущей открытой выпадающей панели: заголовок пункта меню,
       * `'account'` или `null`, если ничего не открыто. Одновременно может
       * быть открыта только одна панель. */
      openDropdownKey: null,
      remainingTime: 0,
      timerInterval: null,
    };
  },
  methods: {
    /**
     * Открывает панель по указанному ключу, либо закрывает её, если она
     * уже была открыта (повторный клик по тому же пункту).
     * @param {string} key - `menu.title` пункта меню или `'account'`.
     */
    toggleDropdown(key) {
      this.openDropdownKey = this.openDropdownKey === key ? null : key;
    },
    /** Закрывает любую открытую выпадающую панель. */
    closeAllDropdowns() {
      this.openDropdownKey = null;
    },
    /**
     * Закрывает открытую панель при клике вне её триггера/содержимого.
     * @param {MouseEvent} event
     */
    handleDocumentClick(event) {
      if (this.openDropdownKey === null) return;

      const target = event.target.closest("[data-dropdown-key]");
      const clickedKey = target
        ? target.getAttribute("data-dropdown-key")
        : null;

      if (clickedKey !== this.openDropdownKey) {
        this.closeAllDropdowns();
      }
    },
    /**
     * Закрывает открытую панель по Esc.
     * @param {KeyboardEvent} event
     */
    handleKeydown(event) {
      if (event.key === "Escape") {
        this.closeAllDropdowns();
      }
    },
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
        "0",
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

      this.closeAllDropdowns();
    },
    /** Переход по пункту выпадающей панели меню. */
    onPanelItemClick(item) {
      this.navigateTo(item.route);
    },
    logout() {
      this.closeAllDropdowns();
      httpServer
        .post("/auth/logout")
        .then(() => {
          this.$router.push("/");
        })
        .catch((err) => {
          console.error("Logout failed:", err);
        });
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
        ? this.$andonMgc ? "/PC-simple-defects-black.png" : "/PC-simple-defects-white.png"
        : "/icon-project/logo-aspm.png";
    },
    logoWidth() {
      return this.isJssLocation ? "240px" : "140px";
    },
    activeMenuColor() {
      return this.isJssLocation ? "#90BA87" : "red";
    },
    isLibraryActive() {
      return (
        this.$route.path === "/InstructionLibrary/" ||
        this.$route.path.startsWith("/InstructionLibrary")
      );
    },
    isDemoMode() {
      return DEMO_MODE;
    },
    navMenu() {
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
          title: "Настройки",
          roles: ["администратор"],
          route: [
            "/NewUser/",
            "/DefectsAdministration/",
            "/DowntimeAdministration/",
            "/AdministrationModelsArticles/",
            "/PersonalList/",
            "/SystemInformation/",
            "/LogInfo/",
            "/ShiftSchedule/",
            "/SoftwareList/",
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
              label: "Администрирование простоев",
              route: "/DowntimeAdministration/",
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
            {
              label: "Дополнительный софт",
              route: "/SoftwareList/",
            },
          ],
        },
      ];
    },
    /** Пункты верхнего меню, отфильтрованные по роли текущего пользователя. */
    visibleNavMenu() {
      const menus = this.navMenu.filter((menu) => menu.roles.includes(this.role));
      if (!DEMO_MODE) return menus;
      return menus.filter((menu) => menu.route.includes("/LayoutsList/")).map((menu) => ({
        ...menu,
        route: ["/LayoutsList/"],
        items: menu.items.filter((item) => item.route === "/LayoutsList/"),
      }));
    },
  },
  mounted() {
    if (this.expiresIn) {
      const now = Date.now();
      this.remainingTime = Math.floor((this.expiresIn - now) / 1000);

      this.startTimer();
    }

    document.addEventListener("click", this.handleDocumentClick);
    document.addEventListener("keydown", this.handleKeydown);
  },
  beforeDestroy() {
    this.stopTimer();
    document.removeEventListener("click", this.handleDocumentClick);
    document.removeEventListener("keydown", this.handleKeydown);
  },
};
</script>

<style scoped>
.app-nav {
  display: flex;
  align-items: center;
  gap: 24px;
  width: 100%;
  min-height: 52px;
  padding: 0 24px;
  background-color: #2d2d2d;
  color: #fff;
  font-family: "Inter", sans-serif;
}

.app-nav__logo {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  /* Резерв слева под бургер-кнопку SideBar.vue (fixed/absolute,
     top:20px; left:15px; width:38px — виден при width > 1200px в App.vue),
     чтобы лого не перекрывалось её линиями. */
  margin-left: 40px;
}

.app-nav__logo-img {
  display: block;
  height: auto;
  max-height: 32px;
  width: auto;
}

.app-nav__menu {
  display: flex;
  align-items: center;
  flex: 1 1 auto;
  gap: 20px;
  flex-wrap: wrap;
}

.app-nav__item {
  position: relative;
}

.app-nav__item-trigger {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  background: none;
  border: none;
  padding: 8px 2px;
  color: #fff;
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
}

.app-nav__item-title {
  white-space: nowrap;
}

.app-nav__item-underline {
  display: block;
  width: 100%;
  height: 2px;
  border-radius: 1px;
  background-color: #6b6b6b;
  transition: background-color 0.15s ease;
}

.app-nav__item-underline--active {
  background-color: var(--active-accent, red);
}

.app-nav__panel {
  position: absolute;
  top: 100%;
  left: 0;
  z-index: 100;
  margin-top: 6px;
  min-width: 220px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px;
  background-color: #fff;
  border-radius: 6px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
}

.app-nav__panel--account {
  left: auto;
  right: 0;
}

.app-nav__panel-item {
  display: block;
  width: 100%;
  text-align: left;
  background: none;
  border: none;
  border-radius: 4px;
  padding: 8px 10px;
  color: #2d2d2d;
  font-family: inherit;
  font-size: 12px;
  text-transform: lowercase;
  cursor: pointer;
  transition: background-color 0.1s ease;
}

.app-nav__panel-item:hover {
  background-color: #f0f0f0;
}

.app-nav__trailing {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: 12px;
  margin-left: auto;
}

.app-nav__trailing-sep {
  display: block;
  flex-shrink: 0;
  width: 1px;
  height: 28px;
  background-color: rgba(255, 255, 255, 0.35);
}

.app-nav__account {
  position: relative;
  flex-shrink: 0;
}

.app-nav__library {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: none;
  border: none;
  border-radius: 4px;
  padding: 6px;
  color: #fff;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.app-nav__library:hover {
  background-color: rgba(255, 255, 255, 0.1);
}

.app-nav__library--active {
  color: var(--active-accent, red);
}

.app-nav__library-icon {
  font-size: 22px;
}

.app-nav__account-trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  background: none;
  border: none;
  padding: 6px;
  color: #fff;
  font-family: inherit;
  cursor: pointer;
}

.app-nav__account-icon {
  font-size: 22px;
}

.app-nav__account-info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  line-height: 1.3;
}

.app-nav__session-timer,
.app-nav__account-name {
  font-size: 11px;
  color: #fff;
  white-space: nowrap;
}

/* На больших экранах бар чуть выше, а пункты меню чуть просторнее —
   базовые значения выше остаются компактными для средних/узких экранов.
   Порог 1400px подобран по факту: на 14" ноуте (масштаб ОС даёт меньшую
   реальную CSS-ширину окна) должно оставаться компактно, увеличение —
   только на действительно широких десктоп-мониторах. */
@media (min-width: 1400px) {
  .app-nav {
    min-height: 62px;
    gap: 36px;
    padding: 0 36px;
  }

  .app-nav__menu {
    gap: 44px;
  }
}

@media (max-width: 1080px) {
  .app-nav {
    gap: 12px;
    padding: 0 12px;
  }

  .app-nav__menu {
    gap: 12px;
  }
}
</style>
