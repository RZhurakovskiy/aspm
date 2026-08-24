/**
 * @fileoverview Vuex-модуль итогов плановых/неплановых простоев текущего РМ.
 * Цифры — из той же строки смены, что колонки отчёта мастера
 * (`getShift2Area_shift`: time_downtime_plan / time_downtime), без разбивки по видам.
 *
 * Состояние глобальное: при смене участка его нужно явно сбрасывать, иначе на новом РМ
 * какое-то время висят цифры предыдущей смены. Запросы помечаются номером, чтобы ответ
 * предыдущего участка не перезаписал уже начатую загрузку следующего.
 */

import { resolveMasterReportShiftRow } from "@/general-functions/masterReportShiftRow"
import { totalsFromMasterReportShiftRow } from "@/general-functions/sumShiftDowntimeTotals"
import { masterReportApi } from "@/store/services/api"

/** Номер последнего запроса — ответы более ранних вызовов игнорируются. */
let fetchRequestId = 0;

const emptyTotals = () => ({
  planned: null,
  unplanned: null,
});

const state = {
  /** @type {number|null} Сумма плановых простоев смены, мин */
  planned: null,
  /** @type {number|null} Сумма неплановых простоев смены, мин */
  unplanned: null,
  /** @type {boolean} Идёт ли загрузка итогов */
  isLoading: false,
};

const getters = {
  getPlannedDowntime: (state) => state.planned,
  getUnplannedDowntime: (state) => state.unplanned,
  getIsLoading: (state) => state.isLoading,
};

const mutations = {
  SET_TOTALS(state, { planned, unplanned }) {
    state.planned = planned;
    state.unplanned = unplanned;
  },
  SET_LOADING(state, isLoading) {
    state.isLoading = isLoading;
  },
  /**
   * Стирает цифры и включает лоадер. Нужно в момент смены участка / старта запроса,
   * чтобы не мелькали значения предыдущей смены.
   */
  BEGIN_FETCH(state) {
    const empty = emptyTotals();
    state.planned = empty.planned;
    state.unplanned = empty.unplanned;
    state.isLoading = true;
  },
  RESET(state) {
    const empty = emptyTotals();
    state.planned = empty.planned;
    state.unplanned = empty.unplanned;
    state.isLoading = false;
  },
};

const actions = {
  reset({ commit }) {
    fetchRequestId += 1;
    commit("RESET");
  },

  beginFetch({ commit }) {
    fetchRequestId += 1;
    commit("BEGIN_FETCH");
  },

  /**
   * Загружает плановые и неплановые простои смены из строки отчёта мастера.
   * @param {import('vuex').ActionContext} ctx
   * @param {{
   *   shiftId: string|number,
   *   areaId?: string|number,
   *   shiftDate?: string,
   *   dayId?: string|number|null,
   * }} payload
   * @returns {Promise<void>}
   */
  async fetchShiftDowntimeTotals(
    { commit },
    { shiftId, areaId, shiftDate, dayId } = {}
  ) {
    if (
      shiftId == null ||
      shiftId === "" ||
      areaId == null ||
      areaId === ""
    ) {
      fetchRequestId += 1;
      commit("RESET");
      return;
    }

    const requestId = ++fetchRequestId;
    commit("BEGIN_FETCH");
    try {
      const row = await resolveMasterReportShiftRow(masterReportApi, {
        shiftId,
        areaId,
        shiftDate,
        dayId,
      });
      if (requestId !== fetchRequestId) {
        return;
      }
      commit("SET_TOTALS", totalsFromMasterReportShiftRow(row));
    } catch (error) {
      if (requestId !== fetchRequestId) {
        return;
      }
      throw error;
    } finally {
      if (requestId === fetchRequestId) {
        commit("SET_LOADING", false);
      }
    }
  },
};

export default {
  namespaced: true,
  state,
  getters,
  mutations,
  actions,
};
