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
          <span class="control-label">Показать фильтры</span>
          <v-switch
            class="ml-3"
            @change="toggleFilters()"
            color="#2d2d2d"
          ></v-switch>
        </div>
        <div class="control-item">
          <FilterChecker
            class="ml-3"
            @filterChecker="applyReviewedFilter"
            :checkerValue.sync="isReviewedShown"
          />
        </div>
      </div>
      <div class="controls-right">
        <v-btn
          v-if="isShowFilter"
          small
          depressed
          class="white--text mr-3"
          color="#718896"
          @click="resetFilters()"
        >
          Сбросить фильтр
        </v-btn>
        <v-btn
          small
          depressed
          color="#2d2d2d"
          dark
          class="add-btn"
          :title="`Добавление в ручной журнал ${terms.gen}`"
          @click="openManualEntryDialog()"
        >
          <v-icon small left>mdi-plus</v-icon>
          Добавить вручную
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
    <DialogRevisionNp />

    <MessageSnackbar
      :showSnackbar.sync="showSnackbar"
      :backgroundSnackbarMessage="backgroundSnackbarMessage"
      :textSnackbarMessage="textSnackbarMessage"
    />

    <DialogAddJournalNP
      @submit="submitManualEntry"
      :isShowDialogAddJournal.sync="isShowDialogAddJournal"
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
import { getTerms } from "@/constants/terminology";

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
      terms: getTerms(),
      isShowFilter: false,
      isShowDialogAddJournal: false,

      showSnackbar: false,
      backgroundSnackbarMessage: "",
      textSnackbarMessage: "",
    };
  },
  computed: {
    ...mapState("revisionNp", [
      "journalDays",
      "pagesCount",
      "isJournalLoading",
      "isJournalLoadFailed",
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
    dateRange() {
      return [this.dateStart, this.dateEnd].join("|");
    },
  },
  watch: {
    // Обе даты меняются вместе при выборе диапазона, поэтому следим за ними одним наблюдателем.
    dateRange() {
      this.applyDateRange();
    },
    filterAreaId() {
      this.fetchJournal();
    },
    isJournalLoadFailed(isFailed) {
      if (isFailed) {
        this.showSnackbarMessage("error", `Не удалось загрузить журнал ${this.terms.gen}`);
      }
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
      "fetchWorkers",
      "fetchArticlesCatalog",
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

    applyReviewedFilter(isReviewedShown) {
      const hadEmptyResult = this.isEmptyResultShown;

      this.setReviewedShown(isReviewedShown);
      this.fetchJournal();

      if (hadEmptyResult) {
        this.showSnackbarMessage(
          "orange",
          "Список данных для фильтрации пуст",
        );
      }
    },

    applyDateRange() {
      if (this.isDateRangeInvalid) {
        this.showSnackbarMessage(
          "orange",
          "Выбранная дата 'ДО' больше выбранной даты 'ОТ', скорректируйте выбор диапазона дат",
        );
        return;
      }
      this.fetchJournal();
    },

    async openManualEntryDialog() {
      this.fetchWorkers();
      this.isShowDialogAddJournal = true;
      try {
        await this.fetchArticlesCatalog();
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
          `Успешное ручное добавление в журнал ${this.terms.gen}`,
        );
        this.isShowDialogAddJournal = false;
      } catch (error) {
        this.showSnackbarMessage(
          "error",
          `Ошибка ручного добавления в журнал ${this.terms.gen}`,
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
  letter-spacing: 0.4px;
  font-weight: 600;
  border-radius: 8px;
}
.control-label,
.controls-left >>> .text-caption {
  font-size: 13px !important;
  color: #2d2d2d;
}
.controls-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 20px;
  background: #f5f6f7;
  border: 1px solid #e8eaed;
  border-radius: 12px;
  margin-bottom: 16px;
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
  padding: 12px 20px;
  margin-bottom: 16px;
  border: 1px solid #e3e6e9;
  border-radius: 12px;
  box-shadow: none !important;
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
