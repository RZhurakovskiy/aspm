<template>
  <v-app>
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

    <div v-if="!isLoginRoute">
      <div style="position: fixed; bottom: 10px; left: 10px; z-index: 9999">
        <v-btn fab small dark color="#2d2d2d" @click="openPdf">
          <v-icon>mdi-help-box-multiple</v-icon>
        </v-btn>
      </div>

      <v-dialog v-model="pdfDialogVisible" scrollable max-width="900px">
        <v-card>
          <v-toolbar dark color="#2d2d2d" dense>
            <v-btn icon dark @click="closeDialog">
              <v-icon>mdi-close</v-icon>
            </v-btn>
            <v-toolbar-title class="text-caption">Инструкция</v-toolbar-title>
            <v-spacer></v-spacer>

            <v-btn
              dark
              small
              color="#718896"
              class="mr-2"
              @click="startTour"
              v-if="isOperatorWorkPlace || isMasterReport"
            >
              <v-icon left small>mdi-map</v-icon>
              Провести тур
            </v-btn>

            <v-btn
              icon
              dark
              :disabled="!currentPdfUrl || !!pdfErrorText"
              @click="downloadPdf"
            >
              <v-icon>mdi-download</v-icon>
            </v-btn>
          </v-toolbar>

          <v-card-text class="pa-0">
            <div v-if="pdfErrorText" class="text-center pa-6">
              <v-icon color="error" large>mdi-alert-circle</v-icon>
              <div class="mt-2">{{ pdfErrorText }}</div>
            </div>

            <div
              v-show="currentPdfUrl && !pdfErrorText"
              class="dialog-pdf-container pa-4"
            >
              <div ref="dialogPdfViewer" class="dialog-pdf-viewer"></div>
            </div>
          </v-card-text>
        </v-card>
      </v-dialog>
    </div>
  </v-app>
</template>

<script>
import JssGlobalLoader from "@/components/LoaderGromalJss/JssGlobalLoader.vue";
import NavigationToInterface from "@/components/general-ui/NavigationToInterface.vue";
import SideBar from "@/components/general-ui/SideBar.vue";
import UpdateInformerDialog from "@/components/general-ui/UpdateInformerDialog.vue";
// Откат к прежнему виду - поменять этот импорт обратно на
// "@/components/general-ui/AllReleasesDialog.vue" (файл не удалён, лежит рядом).
import AllReleasesDialog from "@/components/general-ui/AllReleasesDialogGlass.vue";
import { instructionMap } from "@/instructionMap";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import * as pdfjsLib from "pdfjs-dist";
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.entry";
import { mapGetters } from "vuex";
import { BASE_LOCATION } from "@/config/appEnv";

export default {
  name: "App",
  components: {
    JssGlobalLoader,
    NavigationToInterface,
    SideBar,
    UpdateInformerDialog,
    AllReleasesDialog,
  },
  data() {
    return {
      pdfDialogVisible: false,
      currentPdfUrl: null,
      pdfTitle: null,
      pdfErrorText: null,
      width: 0,
      showAllReleases: false,
    };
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

    isLocation() {
      return BASE_LOCATION === "Bor";
    },
    isJssLocation() {
      return BASE_LOCATION === "Jss";
    },

    pdfInfo() {
      const routeName = this.$route.name;
      const info = instructionMap[routeName];
      if (!info) return null;

      if (
        (routeName === "ShiftInterface" ||
          routeName === "ShiftInterfaceCopy") &&
        Array.isArray(info)
      ) {
        const selectedUrl = this.isLocation ? info[0] : info[1];
        return {
          urls: [selectedUrl],
          title: `Инструкция — ${routeName}`,
        };
      }

      const urls = Array.isArray(info) ? info : [info];
      return {
        urls,
        title: `Инструкция — ${routeName}`,
      };
    },

    pdfUrls() {
      return this.pdfInfo?.urls || null;
    },

    pdfTitleComputed() {
      return this.pdfInfo?.title || `Инструкция для "${this.$route.name}"`;
    },

    isOperatorWorkPlace() {
      return this.$route.name === "OperatorWorkPlace";
    },

    isMasterReport() {
      return this.$route.name === "MasterReport";
    },
  },
  watch: {
    "$route.name"() {
      this.resetPdfDialog();
    },
  },
  methods: {
    openPdf() {
      if (!this.pdfUrls) {
        this.pdfErrorText = "Инструкция для этой страницы не найдена";
        this.currentPdfUrl = null;
        this.pdfTitle = null;
      } else {
        this.currentPdfUrl = this.pdfUrls[0];
        this.pdfTitle = this.pdfTitleComputed;
        this.pdfErrorText = null;
        this.pdfDialogVisible = true;

        this.$nextTick(() => {
          this.renderPdfInDialog(this.currentPdfUrl);
        });
      }
    },

    async renderPdfInDialog(fileURL) {
      const container = this.$refs.dialogPdfViewer;
      if (!container) return;

      container.innerHTML = "";
      pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

      try {
        const loadingTask = pdfjsLib.getDocument(fileURL);
        const pdf = await loadingTask.promise;

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          const page = await pdf.getPage(pageNum);
          const viewport = page.getViewport({ scale: 1.5 });

          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d");
          canvas.height = viewport.height;
          canvas.width = viewport.width;

          container.appendChild(canvas);

          await page.render({
            canvasContext: context,
            viewport,
          }).promise;
        }
      } catch (err) {
        console.error("Ошибка при рендеринге PDF:", err);
        this.pdfErrorText =
          "Не удалось загрузить PDF. Проверьте подключение или файл.";
      }
    },

    downloadPdf() {
      if (!this.currentPdfUrl) return;

      const filename = this.extractFilename(this.currentPdfUrl);

      fetch(this.currentPdfUrl)
        .then((response) => {
          if (!response.ok) throw new Error("Сеть вернула ошибку");
          return response.blob();
        })
        .then((blob) => {
          const blobUrl = window.URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = blobUrl;
          link.download = filename;
          link.style.display = "none";
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(blobUrl);
        })
        .catch((err) => {
          console.error("Ошибка при скачивании PDF:", err);
          this.pdfErrorText = "Не удалось скачать файл";
        });
    },

    extractFilename(url) {
      try {
        const pathname = new URL(url, window.location.origin).pathname;
        return (
          pathname.split("/").pop() || `instruction_${this.$route.name}.pdf`
        );
      } catch (e) {
        return url.split("/").pop() || `instruction.pdf`;
      }
    },

    closeDialog() {
      this.pdfDialogVisible = false;
      this.resetPdfDialog();
    },

    resetPdfDialog() {
      this.currentPdfUrl = null;
      this.pdfTitle = null;
      this.pdfErrorText = null;
      if (this.$refs.dialogPdfViewer) {
        this.$refs.dialogPdfViewer.innerHTML = "";
      }
    },

    startTour() {
      this.closeDialog();

      this.$nextTick(() => {
        setTimeout(() => {
          if (this.isOperatorWorkPlace) {
            this.launchOperatorWorkPlaceTour();
          } else if (this.isMasterReport) {
            this.launchMasterReportTour();
          }
        }, 500);
      });
    },

    launchOperatorWorkPlaceTour() {
      const driverObj = driver({
        showProgress: true,
        nextBtnText: "Далее",
        prevBtnText: "Назад",
        doneBtnText: "Завершить",
        steps: [
          {
            element: "#tour-go-back-button",
            popover: {
              title: "Возврат на предыдущую страницу",
              description:
                'Кнопка "Вернуться" - для перехода на предыдущую страницу.',
              side: "bottom",
              align: "start",
            },
          },
          {
            element: "#tour-close-shift-button",
            popover: {
              title: "Завершение смены",
              description:
                'Кнопка "Завершить смену" - завершает смену и возвращает пользователя на окно авторизации.',
              side: "bottom",
              align: "start",
            },
          },
          {
            element: "#tour-defects-button",
            popover: {
              title: "Переход к дефектам",
              description:
                'Кнопка "ПЕРЕЙТИ К ДЕФЕКТАМ" - для перехода к дефектам.',
              side: "bottom",
              align: "start",
            },
          },
          {
            element: "#tour-master-report-button",
            popover: {
              title: "Переход в отчет мастера",
              description:
                'Кнопка "ПЕРЕЙТИ В ОТЧЕТ МАСТЕРА" - для перехода в отчет мастера.',
              side: "bottom",
              align: "start",
            },
          },
          {
            element: "#tour-start-develop-button",
            popover: {
              title: "Начало наработки",
              description:
                'Кнопка "Начало наработки" - после клика начинается наработка модели.',
              side: "bottom",
              align: "start",
            },
          },
          {
            element: "#tour-current-model-indicator",
            popover: {
              title: "Индикатор текущей модели в наработке",
              description:
                "Индикатор текущей модели в наработке. Если модель в наработке связанна с другой моделью, то отображаются две модели",
              side: "bottom",
              align: "start",
            },
          },
          {
            element: "#tour-next-model-indicator",
            popover: {
              title: "Индикатор следующей модели в наработке",
              description: "Индикатор следующей модели в наработке.",
              side: "bottom",
              align: "start",
            },
          },
          {
            element: "#tour-downtime-card",
            popover: {
              title: "Карточки простоев",
              description:
                "Карточка простоя доступна для взаимодействия. При нажатии на неё простой фиксируется, и карточка подсвечивается красным цветом. Если простой является аварийным, открывается специальное окно для фиксации аварийного простоя.",
              side: "bottom",
              align: "start",
            },
          },
        ],
        onDestroyed: () => {
          console.log("Тур завершен");
        },
      });

      driverObj.drive();
    },

    launchMasterReportTour() {
      const driverObj = driver({
        showProgress: true,
        nextBtnText: "Далее",
        prevBtnText: "Назад",
        doneBtnText: "Завершить",
        steps: [
          {
            element: "#tour-workpiece-detail",
            popover: {
              title: "Информация о детали",
              description:
                "Здесь отображается информация о текущей детали и её параметрах.",
              side: "bottom",
              align: "start",
            },
          },
          {
            element: "#tour-open-shift-buttons",
            popover: {
              title: "Управление сменами",
              description:
                "Кнопки для открытия новой смены или просмотра открытых смен.",
              side: "bottom",
              align: "start",
            },
          },
          {
            element: "#tour-year-selector",
            popover: {
              title: "Выбор года",
              description: "Выберите год для просмотра данных отчета мастера.",
              side: "bottom",
              align: "start",
            },
          },
          {
            element: "#tour-master-report-table",
            popover: {
              title: "Таблица отчета мастера",
              description:
                "Основная таблица с данными по сменам, включая информацию о производстве, браке и качестве.",
              side: "top",
              align: "start",
            },
          },
        ],
        onDestroyed: () => {
          console.log("Тур по отчету мастера завершен");
        },
      });

      driverObj.drive();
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

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}
.fade-enter,
.fade-leave-to {
  opacity: 0;
}

.dialog-pdf-container {
  max-height: 80vh;
  overflow-y: auto;
  background-color: #f9f9f9;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.dialog-pdf-container canvas {
  width: 100%;
  height: auto;
  display: block;
  margin: 10px auto;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
}
</style>
