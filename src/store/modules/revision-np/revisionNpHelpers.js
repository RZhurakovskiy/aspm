/**
 * Чистые функции для модуля `revisionNp`: разбор ответов бэкенда и сборка данных
 * для диалогов. Не зависят от Vuex, поэтому тестируются отдельно.
 */

const DEFAULT_SERIES_COLOR = "#6f757c";

/**
 * Бэкенд присылает id родительского дефекта 1 уровня под разными именами поля.
 * @param {Object} secondLevelDefect
 * @returns {number|string|null|undefined}
 */
export const getFirstLevelParentId = (secondLevelDefect) =>
  secondLevelDefect?.id_1lvl ??
  secondLevelDefect?.id1lvl ??
  secondLevelDefect?.id_lvl_1 ??
  secondLevelDefect?.defect_1lvl_id ??
  secondLevelDefect?.new_id_defect_1lvl;

/**
 * Группирует дефекты 2 уровня по id родителя (ключ — строка).
 * Дефекты без родителя пропускаются.
 * @param {Array<Object>} secondLevelDefects
 * @returns {Object<string, Array<Object>>}
 */
export const groupSecondLevelDefectsByParent = (secondLevelDefects) => {
  const defectsByParentId = {};
  secondLevelDefects.forEach((defect) => {
    const parentId = getFirstLevelParentId(defect);
    if (parentId == null) return;
    const key = String(parentId);
    if (!defectsByParentId[key]) defectsByParentId[key] = [];
    defectsByParentId[key].push(defect);
  });
  return defectsByParentId;
};

/**
 * Достаёт список участков из ответа `getControlPoinsList`: первый лейаут,
 * участки лежат либо во вложенном массиве (`areas[0]`), либо прямо в `areas`.
 * @param {Array<Object>} layouts
 * @returns {Array<Object>}
 */
export const extractAreasFromLayouts = (layouts) => {
  const firstLayout = Array.isArray(layouts) ? layouts[0] : null;
  const areas = firstLayout?.areas;
  if (Array.isArray(areas) && Array.isArray(areas[0])) return areas[0];
  return Array.isArray(areas) ? areas : [];
};

/**
 * @param {Array<Object>} workers - сотрудники с полями `surname` и `name`
 * @returns {Array<Object>} те же сотрудники с полем `fullName`
 */
export const withWorkerFullName = (workers) =>
  workers.map((worker) => ({
    ...worker,
    fullName: worker.surname + " " + worker.name,
  }));

/**
 * Пустая запись для диалога пересмотра (диалог закрыт или ничего не выбрано).
 */
export const createEmptyRevisionItem = () => ({
  date: null,
  isManual: false,
  defectId: null,
  revisionId: null,
  manualDefectNrftId: null,
  where: "",
  shift: "",
  shiftId: null,
  master: "",
  operator: "",
  model: "",
  article: "",
  defectTitle: "",
  defectFirstLevelTitle: "",
  defectSecondLevelTitle: "",
  seriesColor: DEFAULT_SERIES_COLOR,
  quantity: 0,
});

/**
 * Собирает запись для диалога пересмотра из строки журнала.
 * @param {Object} journalEntry - строка таблицы журнала с добавленными полями дефекта и смены
 * @param {string} date - дата дня, в котором лежит запись
 */
export const toRevisionItem = (journalEntry, date) => ({
  date,
  isManual: journalEntry.flag_manual,
  defectId: journalEntry.defects_id,
  revisionId: journalEntry.id,
  manualDefectNrftId: journalEntry.manual_id_defects_nrft,
  where: journalEntry.where,
  shift: journalEntry.shift,
  shiftId: journalEntry.id_shift || null,
  master: journalEntry.master || "",
  operator: journalEntry.operator || "",
  model: journalEntry.model,
  article: journalEntry.article,
  defectTitle: journalEntry.defect || "",
  defectFirstLevelTitle: journalEntry.defect_1lvl || "",
  defectSecondLevelTitle: journalEntry.defect_2lvl || "",
  seriesColor: journalEntry.series_development_color || DEFAULT_SERIES_COLOR,
  quantity: Number(
    journalEntry.total_quantity ?? journalEntry.remainderQnt ?? 0,
  ),
});
