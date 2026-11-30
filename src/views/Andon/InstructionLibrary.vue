<template>
  <div v-if="demoMode" class="pa-6">Библиотека производственных инструкций недоступна в деморежиме.</div>
  <div v-else class="instruction-library">
    <aside class="instruction-library__list">
      <div class="instruction-library__list-header">
        <span>Библиотека инструкций</span>
        <v-btn
          small
          text
          class="instruction-library__download-all"
          :loading="isDownloadingAll"
          :disabled="isDownloadingAll"
          title="Скачать всю инструкцию одним PDF"
          @click="downloadAllPdfs"
        >
          <v-icon left small>mdi-download-multiple</v-icon>
          Скачать всё
        </v-btn>
      </div>
      <div class="instruction-library__list-scroll">
        <div
          v-for="(group, groupIndex) in instructionLibrary"
          :key="groupIndex + '-' + group.section"
          class="library-group"
        >
          <div class="library-group__title">{{ group.section }}</div>
          <button
            v-for="item in group.items"
            :key="item.pdf"
            type="button"
            class="library-item"
            :class="{ 'library-item--active': currentPdfUrl === item.pdf }"
            @click="openLibraryItem(item)"
          >
            {{ item.title }}
            <v-icon small class="library-item__icon">mdi-chevron-right</v-icon>
          </button>
        </div>
      </div>
    </aside>

    <section class="instruction-library__viewer">
      <div class="instruction-library__toolbar">
        <div class="instruction-library__toolbar-title">
          {{ currentLibraryItemTitle || "Выберите инструкцию" }}
        </div>
        <v-btn
          icon
          small
          :disabled="!currentPdfUrl || !!pdfErrorText"
          @click="downloadPdf"
        >
          <v-icon>mdi-download</v-icon>
        </v-btn>
      </div>

      <div class="instruction-library__viewer-scroll">
        <div v-if="pdfErrorText" class="text-center pa-6">
          <v-icon color="error" large>mdi-alert-circle</v-icon>
          <div class="mt-2">{{ pdfErrorText }}</div>
        </div>

        <div
          v-show="currentPdfUrl && !pdfErrorText"
          class="dialog-pdf-container pa-6"
        >
          <div ref="dialogPdfViewer" class="dialog-pdf-viewer"></div>
        </div>
      </div>
    </section>
  </div>
</template>

<script>
import {
  FULL_INSTRUCTION_PDF,
  instructionLibrary,
} from "@/config/instructionLibrary";
import * as pdfjsLib from "pdfjs-dist";
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.entry";
import { DEMO_MODE } from '@/config/appEnv';

export default {
  name: "InstructionLibrary",
  data() {
    return {
      instructionLibrary,
      demoMode: DEMO_MODE,
      currentPdfUrl: null,
      currentLibraryItemTitle: "",
      pdfErrorText: null,
      isDownloadingAll: false,
    };
  },
  mounted() {
    if (DEMO_MODE) return;
    const firstGroup = instructionLibrary[0];
    const firstItem = firstGroup && firstGroup.items[0];
    if (firstItem) {
      this.openLibraryItem(firstItem);
    }
  },
  methods: {
    /**
     * Открывает конкретную инструкцию из списка библиотеки.
     * @param {{title: string, pdf: string}} item
     */
    openLibraryItem(item) {
      this.currentLibraryItemTitle = item.title;
      this.currentPdfUrl = item.pdf;
      this.pdfErrorText = null;

      this.$nextTick(() => {
        this.renderPdf(this.currentPdfUrl);
      });
    },

    async renderPdf(fileURL) {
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
      this.downloadUrl(
        this.currentPdfUrl,
        this.extractFilename(this.currentPdfUrl),
      );
    },

    /** Скачивает заранее собранный полный PDF (генерируется `pnpm run docs:pdf`). */
    async downloadAllPdfs() {
      if (this.isDownloadingAll) return;

      this.isDownloadingAll = true;
      this.pdfErrorText = null;

      try {
        await this.downloadUrl(
          FULL_INSTRUCTION_PDF,
          "andon-user-guide.pdf",
        );
      } catch (err) {
        console.error("Ошибка при скачивании полной инструкции:", err);
        this.pdfErrorText =
          "Полная инструкция ещё не собрана. Запустите pnpm run docs:pdf.";
      } finally {
        this.isDownloadingAll = false;
      }
    },

    async downloadUrl(url, filename) {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Сеть вернула ошибку");
      const blob = await response.blob();
      this.triggerBlobDownload(blob, filename);
    },

    triggerBlobDownload(blob, filename) {
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = filename;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    },

    extractFilename(url) {
      try {
        const pathname = new URL(url, window.location.origin).pathname;
        return pathname.split("/").pop() || "instruction.pdf";
      } catch (e) {
        return url.split("/").pop() || "instruction.pdf";
      }
    },
  },
};
</script>

<style scoped>
.instruction-library {
  display: flex;
  height: calc(100vh - 52px);
  margin: -12px;
  text-align: left;
  background-color: #e9e9e9;
}

.instruction-library__list {
  display: flex;
  flex-direction: column;
  flex: 0 0 340px;
  width: 340px;
  min-width: 280px;
  background-color: #f5f5f5;
  border-right: 1px solid #ddd;
}

.instruction-library__list-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex: 0 0 auto;
  padding: 12px 12px 12px 20px;
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  background-color: #718896;
  border-bottom: 1px solid rgba(0, 0, 0, 0.12);
}

.instruction-library__download-all {
  flex-shrink: 0;
  text-transform: none !important;
  letter-spacing: normal !important;
  color: #fff !important;
  font-weight: 600 !important;
}

.instruction-library__list-scroll {
  flex: 1 1 auto;
  overflow-x: hidden;
  overflow-y: auto;
}

.instruction-library__viewer {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-width: 0;
}

.instruction-library__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: 0 0 auto;
  gap: 12px;
  padding: 10px 16px;
  background-color: #718896;
  color: #fff;
}

.instruction-library__toolbar-title {
  font-size: 13px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.instruction-library__toolbar .v-btn {
  color: #fff !important;
}

.instruction-library__viewer-scroll {
  flex: 1 1 auto;
  min-width: 0;
  overflow-x: hidden;
  overflow-y: auto;
  background-color: #e9e9e9;
}

.dialog-pdf-container {
  min-width: 0;
}

.dialog-pdf-container canvas {
  max-width: 100%;
  width: 100%;
  height: auto;
  display: block;
  margin: 0 auto 24px;
  border-radius: 2px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.18);
}

.dialog-pdf-container canvas:last-child {
  margin-bottom: 0;
}

.library-group {
  padding: 16px 20px 4px;
}

.library-group__title {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #8a8a8a;
  padding: 8px 4px;
}

.library-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  text-align: left;
  background: #fff;
  border: 1px solid #e3e3e3;
  border-radius: 6px;
  padding: 12px 14px;
  margin-bottom: 6px;
  font-size: 13px;
  color: #2d2d2d;
  cursor: pointer;
  transition: border-color 0.12s ease, background-color 0.12s ease;
}

.library-item:hover {
  border-color: #718896;
  background-color: #f5f7f8;
}

.library-item--active {
  border-color: #718896;
  background-color: #eef2f4;
}

.library-item__icon {
  color: #b0b0b0;
  flex: 0 0 auto;
  margin-left: 8px;
}

@media (min-width: 1400px) {
  .instruction-library {
    height: calc(100vh - 62px);
  }
}

@media (max-width: 900px) {
  .instruction-library {
    flex-direction: column;
    height: auto;
    min-height: calc(100vh - 52px);
  }

  .instruction-library__list {
    flex: 0 0 auto;
    width: 100%;
    max-height: 40vh;
  }

  .instruction-library__viewer {
    min-height: 60vh;
  }
}
</style>
