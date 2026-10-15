import { fetchDowntimes } from "@/api/downtime-directory/downtimeDirectoryService";
import { controlPointsApi } from "@/store/services/api";

/** Приложение «Андон» в справочнике сотрудников: из него выбираются ответственные. */
const ANDON_APP_ID = 1;

export const TAB_DOWNTIME_TYPES = "type-downtime";
export const TAB_RESPONSIBLE = "responsible";
export const TAB_DEFECTS = "types-downtime";
export const TAB_EMAIL_LIST = "email-list";
export const TAB_DOWNTIME_MAILING = "downtime-mailing";
/** Данные этих двух вкладок грузят и сохраняют свои панели. */
export const TAB_INTEGRATIONS = "integrations";
export const TAB_SETTINGS = "settings";
/** Служебное значение: открыт диалог добавления простоя, содержимое вкладок скрыто. */
export const TAB_ADD_DOWNTIME_DIALOG = "new-type-downtime";

export const POINT_STATUS_ACTIVE = "active";
const POINT_STATUS_NOT_ACTIVE = "not_active";
const POINT_STATUS_DELETED = "delete";

const createDefaultState = () => ({
  // экран: лейаут и его контрольные точки
  layoutId: null,
  layout: {},
  points: [],
  isPointsLoading: true,
  togglingPointId: null,
  appUsers: [],

  // открытая вкладка карточки точки
  activeTab: "",
  activePointId: null,
  isTabLoading: false,

  // данные вкладок
  problems: [], // типы простоев точки (вкладки «Типы простоев» и «Ответственный»)
  responsibles: [],
  emails: [],
  downtimeMailing: [],
  isDowntimeMailingLoadFailed: false,

  // справочник простоев для диалога добавления
  downtimes: [],
  isDowntimesLoading: false,
});

const getters = {
  /** id простоев, уже добавленных в открытую точку: в диалоге они недоступны. */
  usedDowntimeIds: (state) => state.problems.map((problem) => problem.id_downtime),
};

const mutations = {
  RESET_STATE(state) {
    Object.assign(state, createDefaultState());
  },

  SET_LAYOUT_ID(state, layoutId) {
    state.layoutId = layoutId;
  },
  SET_LAYOUT(state, layout) {
    state.layout = layout;
  },
  SET_POINTS(state, points) {
    state.points = points;
  },
  SET_POINTS_LOADING(state, isLoading) {
    state.isPointsLoading = isLoading;
  },
  SET_TOGGLING_POINT_ID(state, pointId) {
    state.togglingPointId = pointId;
  },
  SET_APP_USERS(state, users) {
    state.appUsers = users;
  },

  SET_ACTIVE_TAB(state, { tab, pointId }) {
    state.activeTab = tab;
    state.activePointId = pointId;
  },
  SET_TAB_LOADING(state, isLoading) {
    state.isTabLoading = isLoading;
  },

  SET_PROBLEMS(state, problems) {
    state.problems = problems;
  },
  SET_RESPONSIBLES(state, responsibles) {
    state.responsibles = responsibles;
  },
  SET_EMAILS(state, emails) {
    state.emails = emails;
  },
  SET_DOWNTIME_MAILING(state, downtimeMailing) {
    state.downtimeMailing = downtimeMailing;
  },
  SET_DOWNTIME_MAILING_LOAD_FAILED(state, isFailed) {
    state.isDowntimeMailingLoadFailed = isFailed;
  },

  SET_DOWNTIMES(state, downtimes) {
    state.downtimes = downtimes;
  },
  SET_DOWNTIMES_LOADING(state, isLoading) {
    state.isDowntimesLoading = isLoading;
  },
};

const actions = {
  // Открытие экрана

  /** Три независимых запроса идут параллельно, как и раньше. */
  init({ commit, dispatch }, layoutId) {
    commit("SET_LAYOUT_ID", layoutId);
    dispatch("fetchAppUsers");
    dispatch("fetchLayout");
    dispatch("fetchPoints");
  },

  resetScreen({ commit }) {
    commit("RESET_STATE");
  },

  async fetchAppUsers({ commit }) {
    try {
      commit("SET_APP_USERS", await controlPointsApi.getAppsUsers(ANDON_APP_ID));
    } catch (error) {
      console.log(error);
    }
  },

  async fetchLayout({ state, commit }) {
    const { layoutId } = state;
    try {
      const layout = await controlPointsApi.getLayoutById(layoutId);
      // экран уже закрыт или открыт другой лейаут: устаревший ответ в store не пишем
      if (state.layoutId === layoutId) commit("SET_LAYOUT", layout);
    } catch (error) {
      console.log(error);
    }
  },

  /** @param {{silent?: boolean}} [options] - без индикатора загрузки списка (обновление после изменения) */
  async fetchPoints({ state, commit }, { silent = false } = {}) {
    const { layoutId } = state;
    const isCurrentLayout = () => state.layoutId === layoutId;
    if (!silent) commit("SET_POINTS_LOADING", true);
    try {
      const points = await controlPointsApi.getControlPoints(layoutId);
      // устаревший ответ (экран закрыт или открыт другой лейаут) в store не пишем
      if (isCurrentLayout()) commit("SET_POINTS", points);
    } catch (error) {
      console.error("Error fetching control points:", error);
    } finally {
      if (isCurrentLayout()) commit("SET_POINTS_LOADING", false);
    }
  },

  // Статус точки

  /**
   * Включает или выключает точку. Блокировка `togglingPointId` держится до конца перечитывания списка,
   * поэтому повторный вызов, пока идёт запрос, игнорируется, а переключатель не мигает старым состоянием.
   * @returns {Promise<boolean>} false, если вызов проигнорирован
   */
  async togglePointStatus({ state, commit, dispatch }, { pointId, currentStatus }) {
    if (state.togglingPointId === pointId) return false;

    const newStatus =
      currentStatus === POINT_STATUS_ACTIVE ? POINT_STATUS_NOT_ACTIVE : POINT_STATUS_ACTIVE;
    commit("SET_TOGGLING_POINT_ID", pointId);
    try {
      await controlPointsApi.changePointStatus({ pointId, status: newStatus });
      await dispatch("fetchPoints", { silent: true });
      return true;
    } finally {
      commit("SET_TOGGLING_POINT_ID", null);
    }
  },

  async deletePoint({ dispatch }, pointId) {
    await controlPointsApi.changePointStatus({ pointId, status: POINT_STATUS_DELETED });
    dispatch("fetchPoints", { silent: true });
  },

  // Вкладки карточки точки

  /**
   * Открывает вкладку точки и грузит её данные. Повторный клик по уже открытой вкладке сворачивает её.
   * Свёртка только здесь: show*-действия вызываются ещё и программно, чтобы перечитать открытую вкладку.
   */
  openTab({ state, commit, dispatch }, { tab, pointId }) {
    if (state.activeTab === tab && state.activePointId === pointId) {
      commit("SET_ACTIVE_TAB", { tab: "", pointId: null });
      return;
    }

    const openers = {
      [TAB_DOWNTIME_TYPES]: "showDowntimeTypes",
      [TAB_RESPONSIBLE]: "showResponsibles",
      [TAB_EMAIL_LIST]: "showEmails",
      [TAB_DOWNTIME_MAILING]: "showDowntimeMailing",
    };
    if (openers[tab]) {
      return dispatch(openers[tab], pointId);
    }
    // «Типы дефектов» грузит DefectsCard через модуль getDefectsArea, «Сторонние системы» и «Настройки» - свои панели
    commit("SET_ACTIVE_TAB", { tab, pointId });
    if (tab === TAB_DEFECTS) {
      return dispatch("getDefectsArea/fetchDefectsArea", pointId, { root: true });
    }
  },

  async showDowntimeTypes({ commit }, pointId) {
    commit("SET_ACTIVE_TAB", { tab: TAB_DOWNTIME_TYPES, pointId });
    commit("SET_PROBLEMS", []);
    commit("SET_TAB_LOADING", true);
    try {
      commit("SET_PROBLEMS", await controlPointsApi.getProblemsByArea(pointId));
    } catch (error) {
      console.log(error);
    } finally {
      commit("SET_TAB_LOADING", false);
    }
  },

  async showResponsibles({ commit, dispatch }, pointId) {
    commit("SET_ACTIVE_TAB", { tab: TAB_RESPONSIBLE, pointId });
    commit("SET_RESPONSIBLES", []);
    commit("SET_TAB_LOADING", true);
    try {
      commit("SET_PROBLEMS", await controlPointsApi.getProblemsByArea(pointId));
      dispatch("fetchResponsibles", pointId);
    } catch (error) {
      console.log(error);
      commit("SET_TAB_LOADING", false);
    }
  },

  async fetchResponsibles({ commit }, pointId) {
    try {
      commit("SET_RESPONSIBLES", await controlPointsApi.getResponsibles(pointId));
    } catch (error) {
      console.log(error);
    } finally {
      commit("SET_TAB_LOADING", false);
    }
  },

  showEmails({ commit, dispatch }, pointId) {
    commit("SET_ACTIVE_TAB", { tab: TAB_EMAIL_LIST, pointId });
    commit("SET_EMAILS", []);
    return dispatch("fetchEmails", pointId);
  },

  async fetchEmails({ commit }, pointId) {
    commit("SET_TAB_LOADING", true);
    try {
      const response = await controlPointsApi.getEmails(pointId);
      commit("SET_EMAILS", response.mailing_list);
    } catch (error) {
      console.log(error);
    } finally {
      commit("SET_TAB_LOADING", false);
    }
  },

  showDowntimeMailing({ commit, dispatch }, pointId) {
    commit("SET_ACTIVE_TAB", { tab: TAB_DOWNTIME_MAILING, pointId });
    commit("SET_DOWNTIME_MAILING", []);
    return dispatch("fetchDowntimeMailing", pointId);
  },

  /** При ошибке поднимает признак `isDowntimeMailingLoadFailed`, по нему экран показывает сообщение. */
  async fetchDowntimeMailing({ commit }, pointId) {
    commit("SET_DOWNTIME_MAILING_LOAD_FAILED", false);
    commit("SET_TAB_LOADING", true);
    try {
      commit("SET_DOWNTIME_MAILING", await controlPointsApi.getDowntimeMailing(pointId));
    } catch (error) {
      commit("SET_DOWNTIME_MAILING_LOAD_FAILED", true);
    } finally {
      commit("SET_TAB_LOADING", false);
    }
  },

  // Типы простоев

  /** Открывает диалог добавления простоя: вкладки скрываются, справочник грузится отдельно. */
  openAddDowntimeDialog({ commit }, pointId) {
    commit("SET_ACTIVE_TAB", { tab: TAB_ADD_DOWNTIME_DIALOG, pointId });
  },

  /** Справочник простоев для диалога добавления. При ошибке очищает список и пробрасывает ошибку. */
  async fetchDowntimeDirectory({ commit }) {
    commit("SET_DOWNTIMES_LOADING", true);
    try {
      commit("SET_DOWNTIMES", await fetchDowntimes());
    } catch (error) {
      commit("SET_DOWNTIMES", []);
      throw error;
    } finally {
      commit("SET_DOWNTIMES_LOADING", false);
    }
  },

  /** Добавляет простой в открытую точку и в любом случае перечитывает список типов простоев. */
  async addDowntimeType({ state, dispatch }, { downtimeId, userIds }) {
    const { activePointId } = state;
    try {
      await controlPointsApi.addProblem({ pointId: activePointId, downtimeId, userIds });
    } finally {
      dispatch("showDowntimeTypes", activePointId);
    }
  },

  async deleteDowntimeType({ dispatch }, { problemId, pointId }) {
    await controlPointsApi.deleteProblem(problemId);
    dispatch("showDowntimeTypes", pointId);
  },

  /** Замена списка после перетаскивания (v-model списка пишет сюда). */
  setProblems({ commit }, problems) {
    commit("SET_PROBLEMS", problems);
  },

  /** Сохраняет порядок. Если не удалось, список перечитывается (восстанавливается) и ошибка пробрасывается. */
  async reorderDowntimeTypes({ state, dispatch }, { position }) {
    const moved = state.problems[position];
    try {
      await controlPointsApi.moveProblem({ problemId: moved.id, position });
    } catch (error) {
      dispatch("showDowntimeTypes", state.activePointId);
      throw error;
    }
  },

  // Ответственные

  async saveResponsibles({ state, dispatch }, { problemId, userIds }) {
    await controlPointsApi.changeResponsibles({ problemId, userIds });
    dispatch("fetchResponsibles", state.activePointId);
  },

  // Рассылка отчёта по email

  async addEmail({ state, dispatch }, mail) {
    await controlPointsApi.addEmail({ areaId: state.activePointId, mail });
    dispatch("fetchEmails", state.activePointId);
  },

  async deleteEmail({ state, dispatch }, mailingId) {
    await controlPointsApi.deleteEmail(mailingId);
    dispatch("fetchEmails", state.activePointId);
  },

  // Рассылка по простоям

  async addDowntimeMailing({ state, dispatch }, { problemId, email, notifyStart, notifyEnd }) {
    await controlPointsApi.addDowntimeMailing({ problemId, email, notifyStart, notifyEnd });
    dispatch("fetchDowntimeMailing", state.activePointId);
  },

  async deleteDowntimeMailing({ state, dispatch }, mailingId) {
    await controlPointsApi.deleteDowntimeMailing(mailingId);
    dispatch("fetchDowntimeMailing", state.activePointId);
  },
};

export default {
  namespaced: true,
  state: createDefaultState,
  getters,
  mutations,
  actions,
};
