import { httpServer } from "@/api/httpClient";

const authConfig = () => ({
  headers: {
    Authorization: "Bearer " + localStorage.jwt,
  },
});

export const fetchShiftTemplates = async () => {
  const response = await httpServer.get("/shift-templates/list", authConfig());
  return Array.isArray(response?.data) ? response.data : [];
};

export const createShiftTemplate = async ({ name, rows }) => {
  const response = await httpServer.post(
    "/shift-templates/create",
    { name, rows },
    authConfig(),
  );
  return response?.data;
};

export const updateShiftTemplate = async (id, { name, rows }) => {
  const response = await httpServer.post(
    "/shift-templates/update",
    { id, name, rows },
    authConfig(),
  );
  return response?.data;
};

export const deleteShiftTemplate = async (id) => {
  const response = await httpServer.post(
    "/shift-templates/delete",
    { id },
    authConfig(),
  );
  return response?.data;
};

export const fetchStmAreas = async () => {
  const response = await httpServer.get("/areas/stm", authConfig());
  return Array.isArray(response?.data) ? response.data : [];
};
