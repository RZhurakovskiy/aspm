import { httpServer } from "@/api/httpClient";

// Графики смен: /api/shift-schedule (modules/shift_schedule на бэкенде).
// Авторизация - cookie (withCredentials в httpServer).

export const fetchShiftSchedules = async () => {
  const response = await httpServer.get("/shift-schedule/list");
  return Array.isArray(response?.data) ? response.data : [];
};

// активные участки с текущим графиком каждого: [{ id, area_title, id_schedule, schedule_title }]
export const fetchShiftScheduleAreas = async () => {
  const response = await httpServer.get("/shift-schedule/areas");
  return Array.isArray(response?.data) ? response.data : [];
};

// { title, items: [{ id?, shift, time_start, time_end, days_of_week }], area_ids, move_areas }
export const createShiftSchedule = async (payload) => {
  const response = await httpServer.post("/shift-schedule/create", payload);
  return response?.data;
};

// то же, что create, плюс id графика
export const updateShiftSchedule = async (payload) => {
  const response = await httpServer.post("/shift-schedule/update", payload);
  return response?.data;
};

export const deleteShiftSchedule = async ({ id, unassignAreas = false }) => {
  const response = await httpServer.post("/shift-schedule/delete", {
    id,
    unassign_areas: unassignAreas,
  });
  return response?.data;
};
