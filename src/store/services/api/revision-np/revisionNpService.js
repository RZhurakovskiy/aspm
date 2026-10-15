/**
 * Сервис API журнала НП (пересмотр НП): журнал, история, сохранение пересмотра,
 * ручное добавление, справочники и данные группового пересмотра.
 *
 * Принимает параметры в camelCase и сам превращает их в имена полей бэкенда,
 * поэтому остальной код не знает про snake_case запросов.
 * Возвращает «сырой» `response.data`, разбором ответа занимается Vuex-модуль `revisionNp`.
 */

// Эндпоинты, которые исторически вызывались с заголовком Authorization.
// Остальные работают по cookie (withCredentials), для них заголовок не передаётся.
const withBearerAuthorization = () => ({
  headers: { Authorization: "Bearer " + localStorage.jwt },
});

class RevisionNpService {
  constructor(httpClient) {
    this.http = httpClient;
  }

  /**
   * Страница журнала НП, сгруппированная по дням и сменам.
   * @param {Object} params
   * @param {number|string} params.layoutId
   * @param {number|string} params.areaId - пустая строка, если участок не выбран
   * @param {number} params.page
   * @param {number} params.limit
   * @param {string} params.revisionStatus - «ПЕРЕСМОТРЕНО» или «НЕ ПЕРЕСМОТРЕНО»
   * @param {string|null} params.dateStart
   * @param {string|null} params.dateEnd
   * @returns {Promise<{dataModel: Array, count_page: number}>}
   */
  async getJournalPage({
    layoutId,
    areaId,
    page,
    limit,
    revisionStatus,
    dateStart,
    dateEnd,
  }) {
    const response = await this.http.post(
      "/revision_np/revision_np_get",
      {
        layout_id: layoutId,
        area_id: areaId,
        page,
        limit,
        flag_revision_check: revisionStatus,
        startDate: dateStart,
        endDate: dateEnd,
      },
      withBearerAuthorization(),
    );
    return response.data;
  }

  /**
   * История пересмотров одной записи НП.
   * @param {number|string} revisionNpId
   */
  async getRevisionHistory(revisionNpId) {
    const response = await this.http.post(
      "/revision_np/revision_np_history_get",
      { revision_np_id: revisionNpId },
    );
    return response.data;
  }

  /**
   * Сохранение пересмотра обычной (не ручной) записи.
   * @returns {Promise<{revision_np_id?: number}>}
   */
  async saveRevision({
    revisionId,
    reviewedQuantity,
    defectId,
    okQuantity,
    scrapItems,
    editorId,
    comment,
  }) {
    const response = await this.http.post(
      "/revision_np/revision_np_set_defects",
      {
        id: revisionId,
        revision: reviewedQuantity,
        id_defect: defectId,
        gp: okQuantity,
        scrap: scrapItems,
        nrft_editor: editorId,
        comment,
      },
    );
    return response.data;
  }

  /**
   * Сохранение пересмотра записи, добавленной вручную.
   * @returns {Promise<{revision_np_id?: number}>}
   */
  async saveManualRevision({
    reviewedQuantity,
    okQuantity,
    scrapItems,
    manualDefectNrftId,
    editorId,
    comment,
  }) {
    const response = await this.http.post(
      "/revision_np/revision_np_set_defects_typical",
      {
        revision: reviewedQuantity,
        gp: okQuantity,
        scrap: scrapItems,
        id_defects_nrft: manualDefectNrftId,
        nrft_editor: editorId,
        comment,
      },
    );
    return response.data;
  }

  /**
   * Ручное добавление записи в журнал НП.
   */
  async addManualEntry({
    areaId,
    layoutId,
    date,
    model,
    article,
    where,
    categoryTitle,
    categoryId,
    quantity,
    masterId,
    masterName,
  }) {
    const response = await this.http.post(
      "/revision_np/revision_np_set_defects_typical_insert",
      {
        area_id: areaId,
        layout_id: layoutId,
        date,
        model,
        article,
        where,
        nrft: categoryTitle,
        nrft_id: categoryId,
        quant_nrft: quantity,
        master_id: masterId,
        master_name: masterName,
      },
    );
    return response.data;
  }

  /**
   * Лейаут и названия участка и производства по id участка.
   * @returns {Promise<{layout_id?: number, layouts_titlle?: string, area_title?: string}>}
   */
  async getAreaContext(areaId) {
    const response = await this.http.post(
      "/andon/get_area_2_id_title",
      { id: areaId },
      withBearerAuthorization(),
    );
    return response.data;
  }

  /**
   * Лейауты с участками (используется список участков для фильтра).
   * @returns {Promise<Array>}
   */
  async getLayoutAreas(layoutId) {
    const response = await this.http.post(
      "/andon/getControlPoinsList",
      { id: layoutId, status: "active" },
      withBearerAuthorization(),
    );
    return response.data;
  }

  /**
   * Категории брака участка.
   * @returns {Promise<{defects: Array}>}
   */
  async getAreaDefectCategories(areaId) {
    const response = await this.http.post(
      "/master_workplace/list_defects_area",
      { id_area: areaId },
    );
    return response.data;
  }

  /**
   * Сотрудники (мастера), для выбора «Кто добавил» / «Кто пересмотрел».
   * @returns {Promise<Array>}
   */
  async getWorkers() {
    const response = await this.http.post("/ControlList/getWorkers", {});
    return response.data;
  }

  /** Дефекты первого уровня. */
  async getDefectsFirstLevel() {
    const response = await this.http.post("/defects/defects_1lvl_get", {});
    return response.data;
  }

  /** Дефекты второго уровня всех родителей сразу. */
  async getDefectsSecondLevel() {
    const response = await this.http.post("/defects/defects_2lvl_get", {});
    return response.data;
  }

  /**
   * Сумма годного для группового пересмотра НП (число на кнопке в списке участков).
   * @returns {Promise<{ok_sum?: number}>}
   */
  async getOkSum({ layoutId, areaId = "", startDate = "", endDate = "" }) {
    const response = await this.http.post(
      "/revision_np_full/revision_np_ok_sum_get",
      {
        layout_id: layoutId,
        area_id: areaId,
        startDate,
        endDate,
      },
      withBearerAuthorization(),
    );
    return response.data;
  }

  /**
   * Дефекты НП конкретной смены (отчёт мастера).
   * @returns {Promise<{data?: Array}>}
   */
  async getShiftNpDefects(shiftId) {
    const response = await this.http.post(
      "/revision_np_full/revision_np_shift_defects",
      { shift_id: shiftId },
      withBearerAuthorization(),
    );
    return response.data;
  }
}

export default RevisionNpService;
