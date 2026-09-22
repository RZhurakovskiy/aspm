import { httpServer } from "@/api/httpClient";

// Связка участка со сторонними системами: /api/area-integrations
// (modules/area_integrations на бэкенде). Авторизация - cookie (withCredentials в httpServer).
// Читать может любой, менять - только администратор (сервер отвечает 403).

// [{ code, title, enabled, settings, locked, updated_at, updated_by }] - список систем и состав
// их настроек задаются на сервере; locked - почему связку сейчас нельзя включить
export const fetchAreaSystems = async (areaId) => {
  const response = await httpServer.get(`/area-integrations/area/${areaId}`);
  return Array.isArray(response?.data) ? response.data : [];
};

// включить/выключить связку участка с одной системой; остальные системы не трогаются
export const saveAreaSystem = async (areaId, code, enabled) => {
  const response = await httpServer.post("/area-integrations/save", {
    area_id: areaId,
    systems: { [code]: enabled },
  });
  return Array.isArray(response?.data) ? response.data : [];
};

// настройки одной системы на участке, например Pi.one: { downtime_trigger_seconds: 300 };
// сохраняются и при выключенной связке
export const saveAreaSystemSettings = async (areaId, code, settings) => {
  const response = await httpServer.post("/area-integrations/save", {
    area_id: areaId,
    settings: { [code]: settings },
  });
  return Array.isArray(response?.data) ? response.data : [];
};
