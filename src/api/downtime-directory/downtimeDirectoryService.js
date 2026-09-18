import { httpServer } from "@/api/httpClient";

// Справочник простоев: /api/downtime-directory (modules/downtime_directory на бэкенде).
// Авторизация - cookie (withCredentials в httpServer). Чтение доступно всем, изменение -
// только администратору.

// [{ id, code, title, classification_downtime, sound_delay_minutes, melody, call_duty,
//    id_duty_sip_external, points: [{ problem_id, point_id, area_title, layout_title, point_active }] }]
export const fetchDowntimes = async () => {
  const response = await httpServer.get("/downtime-directory/list");
  return Array.isArray(response?.data) ? response.data : [];
};

// { code, title, classification_downtime, sound_delay_minutes, melody, call_duty, id_duty_sip_external }
export const createDowntime = async (payload) => {
  const response = await httpServer.post("/downtime-directory/create", payload);
  return response?.data;
};

// то же, что create, плюс id; изменения сразу действуют во всех точках
export const updateDowntime = async (payload) => {
  const response = await httpServer.post("/downtime-directory/update", payload);
  return response?.data;
};

// мягкое удаление; простой удаляется и из всех контрольных точек
export const deleteDowntime = async (id) => {
  const response = await httpServer.post("/downtime-directory/delete", { id });
  return response?.data;
};

// дежурные (внешние номера sip): [{ id, comment }]. Внешний сервис телефонии доступен не на
// всех площадках - ошибку обрабатывает вызывающий.
export const fetchDutyList = async () => {
  const response = await httpServer.post("/maitanence/get_sip_external");
  return Array.isArray(response?.data?.data) ? response.data.data : [];
};
