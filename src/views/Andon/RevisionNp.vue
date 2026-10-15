<template>
  <div class="mb-10 text-subtitle-2">
    <!-- Полоса заголовка как в WorkPlaceList -->
    <v-row class="mb-3" dense>
      <v-col>
        <PageHeader :title="journalPageTitle" />
      </v-col>
    </v-row>

    <!-- Панель управления: фильтры + пересмотренные -->
    <div class="controls-bar">
      <div class="controls-left">
        <div class="control-item">
          <span>Показать фильтры</span>
          <v-switch
            class="ml-3"
            @change="toggleFilters()"
            color="#2d2d2d"
          ></v-switch>
        </div>
        <div class="control-item">
          <FilterChecker
            class="ml-3"
            @filterChecker="filterCheckerTable"
            :checkerValue.sync="isReviewedShown"
          />
        </div>
      </div>
      <div class="controls-right">
        <v-btn
          v-if="isShowFilter"
          small
          class="white--text mr-3"
          color="#718896"
          @click="resetFilters()"
        >
          Сбросить фильтр
        </v-btn>
        <v-btn
          small
          color="#2d2d2d"
          dark
          class="add-btn"
          @click="openManualEntryDialog()"
        >
          Добавление в ручной журнал НП
        </v-btn>
      </div>
    </div>

    <!-- Фильтры -->
    <v-card v-if="isShowFilter" class="filters-card">
      <FilteredTable
        :dateStart.sync="dateStart"
        :dateEnd.sync="dateEnd"
        :areasList="layoutAreas"
        :areaId.sync="filterAreaId"
      />
    </v-card>

    <div class="table-container">
      <v-overlay
        v-if="isJournalLoading && !isEmptyResultShown"
        class="preloader"
        color="#fff"
        opacity="1"
      >
        <v-progress-circular indeterminate color="#2D2D2D" size="32" />
        <p class="black--text mt-2">Загрузка данных...</p>
      </v-overlay>
      <RevisionNpTable
        v-else
        :dataModel="journalDays"
        :showReviewed="isReviewedShown"
      />
      <v-pagination
        v-if="!isEmptyResultShown"
        color="#2D2D2D"
        :value="filters.page"
        :length="pagesCount"
        @input="changePage"
        class="mt-5"
      ></v-pagination>
    </div>

    <EmptyState v-if="isEmptyResultShown" message="Список пуст" />
    <DialogRevisionNp
      :accentBackground="accentBackground"
      :buttonCanselBackground="buttonCanselBackground"
      :accentBackgroundColor="accentBackgroundColor"
    />

    <MessageSnackbar
      :showSnackbar.sync="showSnackbar"
      :backgroundSnackbarMessage="backgroundSnackbarMessage"
      :textSnackbarMessage="textSnackbarMessage"
    />

    <DialogAddJournalNP
      @submit="submitManualEntry"
      :isShowDialogAddJournal.sync="isShowDialogAddJournal"
      :accentBackground="accentBackground"
      :buttonCanselBackground="buttonCanselBackground"
      :accentBackgroundColor="accentBackgroundColor"
    />
  </div>
</template>

<script>
import { mapActions, mapGetters, mapMutations, mapState } from "vuex";

import PageHeader from "@/components/general-ui/PageHeader.vue";
import EmptyState from "@/components/general-ui/EmptyState.vue";

import DialogRevisionNp from "@/components/revision-np/DialogRevisionNp.vue";
import FilteredTable from "@/components/revision-np/FilteredTable.vue";
import RevisionNpTable from "@/components/revision-np/RevisionNpTable.vue";

import FilterChecker from "@/components/general-ui/FilterChecker.vue";
import MessageSnackbar from "@/components/general-ui/message-ui/MessageSnackbar.vue";
import DialogAddJournalNP from "@/components/revision-np/DialogAddJournalNP.vue";

import {
  accentBackground,
  accentBackgroundColor,
  buttonCanselBackground,
} from "@/constans/colors.js";

export default {
  components: {
    PageHeader,
    EmptyState,
    MessageSnackbar,

    FilteredTable,
    RevisionNpTable,
    DialogRevisionNp,

    FilterChecker,
    DialogAddJournalNP,
  },
  data() {
    return {
      isShowFilter: false,
      isShowDialogAddJournal: false,

      showSnackbar: false,
      backgroundSnackbarMessage: "",
      textSnackbarMessage: "",

      accentBackground,
      buttonCanselBackground,
      accentBackgroundColor,
    };
  },
  computed: {
    ...mapState("revisionNp", [
      "journalDays",
      "pagesCount",
      "isJournalLoading",
      "isEmptyResultShown",
      "layoutAreas",
      "filters",
    ]),
    ...mapGetters("revisionNp", ["journalPageTitle", "isDateRangeInvalid"]),

    isReviewedShown: {
      get() {
        return this.filters.isReviewedShown;
      },
      set(isReviewedShown) {
        this.setReviewedShown(isReviewedShown);
      },
    },
    filterAreaId: {
      get() {
        return this.filters.areaId;
      },
      set(areaId) {
        this.setFilterAreaId(areaId);
      },
    },
    dateStart: {
      get() {
        return this.filters.dateStart;
      },
      set(dateStart) {
        this.setFilterDateStart(dateStart);
      },
    },
    dateEnd: {
      get() {
        return this.filters.dateEnd;
      },
      set(dateEnd) {
        this.setFilterDateEnd(dateEnd);
      },
    },
  },
  watch: {
    dateStart() {
      this.fetchJournal();
    },
    // Смена даты «ДО» только проверяет диапазон и журнал сама не перезапрашивает — как и раньше.
    dateEnd() {
      this.warnAboutInvalidDateRange();
    },
    filterAreaId() {
      this.fetchJournal();
    },
  },
  created() {
    this.initJournal(this.$route.params.id);
  },
  beforeDestroy() {
    this.resetJournal();
  },
  methods: {
    ...mapActions("revisionNp", [
      "initJournal",
      "resetJournal",
      "fetchJournal",
      "changePage",
      "loadWorkers",
      "loadArticlesCatalog",
      "addManualEntry",
    ]),
    ...mapMutations("revisionNp", {
      setReviewedShown: "SET_REVIEWED_SHOWN",
      setFilterAreaId: "SET_FILTER_AREA_ID",
      setFilterDateStart: "SET_FILTER_DATE_START",
      setFilterDateEnd: "SET_FILTER_DATE_END",
      resetFilters: "RESET_FILTERS",
    }),

    toggleFilters() {
      this.isShowFilter = !this.isShowFilter;
      if (!this.isShowFilter) {
        this.resetFilters();
      }
    },

    filterCheckerTable(isReviewedShown) {
      const hadEmptyResult =
        this.journalDays.length === 0 && this.isEmptyResultShown;

      this.setReviewedShown(isReviewedShown);
      this.fetchJournal();

      if (hadEmptyResult) {
        this.showSnackbarMessage(
          "orange",
          "Список данных для фильтрации пуст",
        );
      }
    },

    warnAboutInvalidDateRange() {
      if (this.isDateRangeInvalid) {
        this.showSnackbarMessage(
          "orange",
          "Выбранная дата 'ДО' больше выбранной даты 'ОТ', скорректируйте выбор диапазона дат",
        );
      }
    },

    async openManualEntryDialog() {
      this.loadWorkers();
      this.isShowDialogAddJournal = true;
      try {
        await this.loadArticlesCatalog();
      } catch (error) {
        this.showSnackbarMessage(
          "error",
          "Не удалось загрузить справочник артикулов",
        );
      }
    },

    async submitManualEntry(manualEntry) {
      try {
        await this.addManualEntry(manualEntry);
        this.showSnackbarMessage(
          "success",
          "Успешное ручное добавление в журнал НП",
        );
        this.isShowDialogAddJournal = false;
      } catch (error) {
        this.showSnackbarMessage(
          "error",
          "Ошибка ручного добавления в журнал НП",
        );
      }
    },

    showSnackbarMessage(color, text) {
      this.showSnackbar = true;
      this.backgroundSnackbarMessage = color;
      this.textSnackbarMessage = text;
    },
  },
};
</script>
<style scoped>
.add-btn {
  letter-spacing: 0.2px;
}
.controls-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 16px;
  background: #f5f6f7;
  border-radius: 10px;
  margin-bottom: 12px;
}
.controls-left {
  display: flex;
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;
}
.control-item {
  display: flex;
  align-items: center;
  gap: 8px;
}
.controls-right {
  display: flex;
  align-items: center;
}
.filters-card {
  padding: 12px 16px;
  margin-bottom: 16px;
}
.table-container {
  position: relative;
  width: 100%;
}
.table-container .preloader {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10;
}
</style>
