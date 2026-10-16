import Vue from "vue";
import { BASE_LOCATION } from "@/config/appEnv";
import { getTerms } from "@/constants/terminology";
import { defectsAdministrationApi, revisionNpApi } from "@/store/services/api";
import {
  createEmptyRevisionItem,
  extractAreasFromLayouts,
  groupSecondLevelDefectsByParent,
  toRevisionItem,
  withWorkerFullName,
} from "./revisionNpHelpers";

export const JOURNAL_PAGE_SIZE = 10;
export const MIN_ARTICLE_SEARCH_LENGTH = 7;

const REVISION_STATUS_REVIEWED = "ПЕРЕСМОТРЕНО";
const REVISION_STATUS_NOT_REVIEWED = "НЕ ПЕРЕСМОТРЕНО";
const FETCH_ARTICLES_ACTION = "getModelByArticle/fetchModelByArticle";

const isBorLocation = () => BASE_LOCATION === "Bor";

const createDefaultState = () => ({
  // контекст экрана: какой участок открыт и к какому лейауту он относится
  currentAreaId: null,
  layoutId: null,
  areaTitle: "",
  productionTitle: "",
  layoutAreas: [],

  // журнал: страница данных и фильтры
  journalDays: [],
  pagesCount: null,
  isJournalLoading: false,
  isJournalLoadFailed: false,
  isEmptyResultShown: false,
  filters: {
    page: 1,
    areaId: "",
    dateStart: "",
    dateEnd: "",
    isReviewedShown: false,
  },

  // история пересмотров по id записи о несоответствующей продукции
  historyByRevisionId: {},
  historyLoadingByRevisionId: {},

  // справочники для диалогов
  workers: [],
  areaDefectCategories: [],
  areaDefectCategoriesAreaId: null,
  isAreaDefectCategoriesLoading: false,
  defectsFirstLevel: [],
  defectsSecondLevelByParentId: {},

  // артикулы: на Бору результат поиска, на остальных локациях весь справочник
  articles: [],
  isArticlesLoading: false,
  manualEntryModelName: "",

  // диалог пересмотра выбранной записи
  isRevisionDialogOpen: false,
  revisionItem: createEmptyRevisionItem(),
});

const getters = {
  revisionStatus: (state) =>
    state.filters.isReviewedShown === true
      ? REVISION_STATUS_REVIEWED
      : REVISION_STATUS_NOT_REVIEWED,

  // Диапазон неверен, только если заданы обе даты и «ОТ» позже «ДО».
  isDateRangeInvalid: (state) =>
    Boolean(state.filters.dateStart && state.filters.dateEnd) &&
    state.filters.dateStart > state.filters.dateEnd,

  filterAreaTitle: (state) => {
    if (!state.filters.areaId) return "";
    const filterArea = state.layoutAreas.find(
      (area) => String(area.id) === String(state.filters.areaId),
    );
    return filterArea?.area_title || filterArea?.title || "";
  },

  journalPageTitle: (state, getters) => {
    const headerTarget =
      getters.filterAreaTitle ||
      state.productionTitle ||
      state.areaTitle ||
      "";
    return "Журнал " + getTerms().gen + " / " + headerTarget;
  },
};

const mutations = {
  RESET_STATE(state) {
    Object.assign(state, createDefaultState());
  },

  SET_CURRENT_AREA_ID(state, areaId) {
    state.currentAreaId = areaId;
  },
  SET_AREA_CONTEXT(state, { layoutId, areaTitle, productionTitle }) {
    state.layoutId = layoutId;
    state.areaTitle = areaTitle;
    state.productionTitle = productionTitle;
  },
  SET_AREA_TITLE(state, areaTitle) {
    state.areaTitle = areaTitle;
  },
  SET_LAYOUT_AREAS(state, areas) {
    state.layoutAreas = areas;
  },

  SET_JOURNAL_DAYS(state, days) {
    state.journalDays = days;
  },
  SET_PAGES_COUNT(state, pagesCount) {
    state.pagesCount = pagesCount;
  },
  SET_JOURNAL_LOADING(state, isLoading) {
    state.isJournalLoading = isLoading;
  },
  SET_JOURNAL_LOAD_FAILED(state, isFailed) {
    state.isJournalLoadFailed = isFailed;
  },
  SET_EMPTY_RESULT_SHOWN(state, isEmpty) {
    state.isEmptyResultShown = isEmpty;
  },

  SET_FILTER_PAGE(state, page) {
    state.filters.page = page;
  },
  SET_FILTER_AREA_ID(state, areaId) {
    state.filters.areaId = areaId;
  },
  SET_FILTER_DATE_START(state, dateStart) {
    state.filters.dateStart = dateStart;
  },
  SET_FILTER_DATE_END(state, dateEnd) {
    state.filters.dateEnd = dateEnd;
  },
  SET_REVIEWED_SHOWN(state, isReviewedShown) {
    state.filters.isReviewedShown = isReviewedShown;
  },
  RESET_FILTERS(state) {
    state.filters.areaId = "";
    state.filters.dateStart = null;
    state.filters.dateEnd = null;
  },

  SET_HISTORY(state, { revisionNpId, history }) {
    Vue.set(state.historyByRevisionId, revisionNpId, history);
  },
  SET_HISTORY_LOADING(state, { revisionNpId, isLoading }) {
    Vue.set(state.historyLoadingByRevisionId, revisionNpId, isLoading);
  },
  CLEAR_HISTORY(state, revisionNpId) {
    Vue.delete(state.historyByRevisionId, revisionNpId);
    Vue.delete(state.historyLoadingByRevisionId, revisionNpId);
  },

  SET_WORKERS(state, workers) {
    state.workers = workers;
  },
  SET_AREA_DEFECT_CATEGORIES_AREA_ID(state, areaId) {
    state.areaDefectCategoriesAreaId = areaId;
  },
  SET_AREA_DEFECT_CATEGORIES(state, categories) {
    state.areaDefectCategories = categories;
  },
  SET_AREA_DEFECT_CATEGORIES_LOADING(state, isLoading) {
    state.isAreaDefectCategoriesLoading = isLoading;
  },
  SET_DEFECTS_FIRST_LEVEL(state, defects) {
    state.defectsFirstLevel = defects;
  },
  SET_DEFECTS_SECOND_LEVEL_BY_PARENT(state, defectsByParentId) {
    state.defectsSecondLevelByParentId = defectsByParentId;
  },

  SET_ARTICLES(state, articles) {
    state.articles = articles;
  },
  SET_ARTICLES_LOADING(state, isLoading) {
    state.isArticlesLoading = isLoading;
  },
  SET_MANUAL_ENTRY_MODEL_NAME(state, modelName) {
    state.manualEntryModelName = modelName;
  },

  SET_REVISION_DIALOG_OPEN(state, isOpen) {
    state.isRevisionDialogOpen = isOpen;
  },
  SET_REVISION_ITEM(state, revisionItem) {
    state.revisionItem = revisionItem;
  },
};

const actions = {
  // Открытие экрана

  async initJournal({ commit, dispatch }, currentAreaId) {
    commit("SET_CURRENT_AREA_ID", currentAreaId);
    await dispatch("fetchAreaContext");
    await dispatch("fetchLayoutAreas");
    await dispatch("fetchJournal");
    dispatch("fetchAreaDefectCategories");
  },

  resetJournal({ commit }) {
    commit("RESET_STATE");
  },

  async fetchAreaContext({ state, commit }) {
    try {
      const areaContext = await revisionNpApi.getAreaContext(
        state.currentAreaId,
      );
      commit("SET_AREA_CONTEXT", {
        productionTitle: areaContext?.layouts_titlle || "",
        layoutId: areaContext?.layout_id || state.layoutId,
        areaTitle: areaContext?.area_title || state.areaTitle,
      });
    } catch (error) {
      console.log(error);
    }
  },

  async fetchLayoutAreas({ state, commit, dispatch }) {
    try {
      if (!state.layoutId) {
        await dispatch("fetchAreaContext");
      }
      if (!state.layoutId) return;

      const layouts = await revisionNpApi.getLayoutAreas(state.layoutId);
      const areas = extractAreasFromLayouts(layouts);
      const currentArea = areas.find(
        (area) => String(area.id) === String(state.currentAreaId),
      );
      commit("SET_LAYOUT_AREAS", areas);
      commit(
        "SET_AREA_TITLE",
        currentArea?.area_title || currentArea?.title || state.areaTitle,
      );
    } catch (error) {
      console.log(error);
    }
  },

  /**
   * Категории брака участка. Без аргумента берётся участок открытой страницы,
   * в ручном добавлении - участок, выбранный в «Откуда».
   * Ответ для участка, который уже не актуален, отбрасывается.
   * Пока идёт запрос, `isAreaDefectCategoriesLoading` поднят: по нему диалог отличает загрузку от
   * участка без категорий.
   */
  async fetchAreaDefectCategories(
    { state, commit },
    areaId = state.currentAreaId,
  ) {
    const isCurrentArea = () =>
      String(state.areaDefectCategoriesAreaId) === String(areaId);
    commit("SET_AREA_DEFECT_CATEGORIES_AREA_ID", areaId);
    commit("SET_AREA_DEFECT_CATEGORIES_LOADING", true);
    try {
      const { defects } = await revisionNpApi.getAreaDefectCategories(areaId);
      if (!isCurrentArea()) return;
      commit("SET_AREA_DEFECT_CATEGORIES", defects);
    } catch (error) {
      console.log(error);
    } finally {
      if (isCurrentArea()) commit("SET_AREA_DEFECT_CATEGORIES_LOADING", false);
    }
  },

  // Журнал

  async fetchJournal({ state, getters, commit }) {
    commit("SET_JOURNAL_LOADING", true);
    commit("SET_JOURNAL_LOAD_FAILED", false);
    try {
      const { filters } = state;
      const journal = await revisionNpApi.getJournalPage({
        layoutId: state.layoutId,
        areaId: filters.areaId,
        page: filters.page,
        limit: JOURNAL_PAGE_SIZE,
        revisionStatus: getters.revisionStatus,
        dateStart: filters.dateStart,
        dateEnd: filters.dateEnd,
      });
      const days = journal.dataModel;
      commit("SET_EMPTY_RESULT_SHOWN", days.length === 0);
      commit("SET_JOURNAL_DAYS", days);
      commit("SET_PAGES_COUNT", journal.count_page);
    } catch (error) {
      console.log(error);
      commit("SET_JOURNAL_LOAD_FAILED", true);
    } finally {
      commit("SET_JOURNAL_LOADING", false);
    }
  },

  changePage({ commit, dispatch }, page) {
    commit("SET_FILTER_PAGE", page);
    return dispatch("fetchJournal");
  },

  async fetchHistory({ state, commit }, revisionNpId) {
    if (!revisionNpId) return;
    if (state.historyByRevisionId[revisionNpId]) return;
    if (state.historyLoadingByRevisionId[revisionNpId]) return;

    commit("SET_HISTORY_LOADING", { revisionNpId, isLoading: true });
    try {
      const history = await revisionNpApi.getRevisionHistory(revisionNpId);
      commit("SET_HISTORY", { revisionNpId, history });
    } catch (error) {
      console.log(error);
    } finally {
      commit("SET_HISTORY_LOADING", { revisionNpId, isLoading: false });
    }
  },

  refreshHistory({ commit, dispatch }, revisionNpId) {
    commit("CLEAR_HISTORY", revisionNpId);
    return dispatch("fetchHistory", revisionNpId);
  },

  // Диалог пересмотра

  openRevisionDialog({ commit, dispatch }, { model, shift, defect, date }) {
    dispatch("fetchWorkers");
    commit("SET_REVISION_ITEM", toRevisionItem({ model, shift, defect, date }));
    commit("SET_REVISION_DIALOG_OPEN", true);
    dispatch("fetchDefectCatalogs");
  },

  closeRevisionDialog({ commit }) {
    commit("SET_REVISION_DIALOG_OPEN", false);
    commit("SET_REVISION_ITEM", createEmptyRevisionItem());
  },

  async submitRevision(
    { state, dispatch },
    { reviewedQuantity, okQuantity, scrapItems, editorId, comment },
  ) {
    const { revisionItem } = state;
    try {
      const savedRevision = revisionItem.isManual
        ? await revisionNpApi.saveManualRevision({
            reviewedQuantity,
            okQuantity,
            scrapItems,
            manualDefectNrftId: revisionItem.manualDefectNrftId,
            editorId,
            comment,
          })
        : await revisionNpApi.saveRevision({
            revisionId: revisionItem.revisionId,
            reviewedQuantity,
            defectId: revisionItem.defectId,
            okQuantity,
            scrapItems,
            editorId,
            comment,
          });

      if (savedRevision?.revision_np_id) {
        dispatch("refreshHistory", savedRevision.revision_np_id);
      }
      dispatch("fetchJournal");
    } catch (error) {
      console.log(error);
    } finally {
      dispatch("closeRevisionDialog");
    }
  },

  async fetchDefectCatalogs({ commit, dispatch }) {
    try {
      const firstLevel = await defectsAdministrationApi.fetchOneLevelDefects();
      commit(
        "SET_DEFECTS_FIRST_LEVEL",
        Array.isArray(firstLevel) ? firstLevel : [],
      );
      await dispatch("fetchDefectsSecondLevel");
    } catch (error) {
      commit("SET_DEFECTS_FIRST_LEVEL", []);
    }
  },

  async fetchDefectsSecondLevel({ commit }) {
    try {
      const secondLevel = await revisionNpApi.getDefectsSecondLevel();
      commit(
        "SET_DEFECTS_SECOND_LEVEL_BY_PARENT",
        groupSecondLevelDefectsByParent(
          Array.isArray(secondLevel) ? secondLevel : [],
        ),
      );
    } catch (error) {
      commit("SET_DEFECTS_SECOND_LEVEL_BY_PARENT", {});
    }
  },

  // Ручное добавление в журнал

  async fetchWorkers({ commit }) {
    try {
      const workers = await revisionNpApi.getWorkers();
      commit("SET_WORKERS", withWorkerFullName(workers));
    } catch (error) {
      console.log(error);
    }
  },

  /**
   * Вне Бора: весь справочник артикулов один раз. На Бору ничего не делает.
   * При ошибке очищает список и пробрасывает ошибку, чтобы экран показал сообщение.
   */
  async fetchArticlesCatalog({ state, commit, dispatch }) {
    if (isBorLocation()) return;
    if (state.isArticlesLoading || state.articles.length) return;

    commit("SET_ARTICLES_LOADING", true);
    try {
      const catalog = await dispatch(FETCH_ARTICLES_ACTION, "", { root: true });
      commit("SET_ARTICLES", Array.isArray(catalog) ? catalog : []);
    } catch (error) {
      commit("SET_ARTICLES", []);
      throw error;
    } finally {
      commit("SET_ARTICLES_LOADING", false);
    }
  },

  /**
   * На Бору: поиск артикулов по вводу от 7 символов. Модель берётся
   * у первого найденного. Вне Бора и при коротком вводе ничего не делает.
   */
  async searchArticles({ commit, dispatch }, query) {
    if (!isBorLocation()) return;
    if (query == null || query.length < MIN_ARTICLE_SEARCH_LENGTH) return;

    try {
      const foundArticles = await dispatch(FETCH_ARTICLES_ACTION, query, {
        root: true,
      });
      if (!foundArticles.length) return;

      commit("SET_MANUAL_ENTRY_MODEL_NAME", foundArticles[0].materialname);
      commit("SET_ARTICLES", foundArticles);
    } catch (error) {
      console.log(error);
    }
  },

  /**
   * Сбрасывает модель, подставленную поиском (Бор), когда диалог закрыт или отправлен,
   * и возвращает категории брака участка страницы, если в диалоге выбирали другой участок.
   */
  resetManualEntryDraft({ state, commit, dispatch }) {
    commit("SET_MANUAL_ENTRY_MODEL_NAME", "");
    if (
      String(state.areaDefectCategoriesAreaId) !== String(state.currentAreaId)
    ) {
      dispatch("fetchAreaDefectCategories");
    }
  },

  async addManualEntry(
    { state, dispatch },
    {
      areaId = state.currentAreaId,
      date,
      where,
      model,
      article,
      quantity,
      category,
      workerId,
    },
  ) {
    const worker = state.workers.find(
      (candidate) => String(candidate.id) === String(workerId),
    );
    await revisionNpApi.addManualEntry({
      areaId,
      layoutId: state.layoutId,
      date,
      model,
      article,
      where,
      categoryTitle: category.title,
      categoryId: category.id,
      quantity,
      masterId: workerId,
      masterName: worker ? worker.fullName : null,
    });
    dispatch("fetchJournal");
  },

  // Данные для других экранов

  /** Сумма годного для кнопки группового пересмотра несоответствующей продукции в списке участков. */
  async fetchOkSum(_context, params) {
    const sums = await revisionNpApi.getOkSum(params);
    return Number(sums?.ok_sum || 0);
  },

  /** Дефекты несоответствующей продукции смены для отчёта мастера. */
  async fetchShiftNpDefects(_context, shiftId) {
    if (!shiftId) return [];
    const shiftDefects = await revisionNpApi.getShiftNpDefects(shiftId);
    return Array.isArray(shiftDefects?.data) ? shiftDefects.data : [];
  },
};

export default {
  namespaced: true,
  state: createDefaultState,
  getters,
  mutations,
  actions,
};
