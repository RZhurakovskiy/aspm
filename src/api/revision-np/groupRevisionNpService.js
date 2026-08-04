import { httpServer } from "@/api/httpClient";

const authConfig = () => ({
  headers: {
    Authorization: "Bearer " + localStorage.jwt,
  },
});

export const fetchRevisionNpFullData = async ({
  layoutId,
  areaId = "",
  startDate = "",
  endDate = "",
} = {}) => {
  if (!layoutId) {
    return [];
  }

  const response = await httpServer.post(
    "/revision_np_full/revision_np_full_get",
    {
      layout_id: layoutId,
      area_id: areaId,
      startDate,
      endDate,
    },
    authConfig(),
  );

  return Array.isArray(response?.data?.dataModel) ? response.data.dataModel : [];
};

export const extractRevisionNpIds = (dataModel = []) => {
  const ids = new Set();

  (Array.isArray(dataModel) ? dataModel : []).forEach((dayItem) => {
    (dayItem?.shift || []).forEach((shiftItem) => {
      (shiftItem?.model || []).forEach((modelItem) => {
        (modelItem?.defects || []).forEach((defectItem) => {
          const revisionId = Number(defectItem?.revision_np_id || 0);
          if (revisionId > 0) {
            ids.add(revisionId);
          }
        });
      });
    });
  });

  return Array.from(ids);
};

export const fetchRevisionNpHistory = async (revisionNpId) => {
  if (!revisionNpId) return null;

  const response = await httpServer.post(
    "/revision_np/revision_np_history_get",
    {
      revision_np_id: revisionNpId,
    },
    authConfig(),
  );

  return response?.data || null;
};

export const calculateRevisionNpOkSum = async ({
  layoutId,
  areaId = "",
  startDate = "",
  endDate = "",
} = {}) => {
  const response = await httpServer.post(
    "/revision_np_full/revision_np_ok_sum_get",
    {
      layout_id: layoutId,
      area_id: areaId,
      startDate,
      endDate,
    },
    authConfig(),
  );

  const okSum = Number(response?.data?.ok_sum || 0);

  return {
    dataModel: [],
    okSum,
    revisionIds: [],
  };
};

export const fetchShiftNpDefects = async (shiftId) => {
  if (!shiftId) return []
  const response = await httpServer.post(
    '/revision_np_full/revision_np_shift_defects',
    { shift_id: shiftId },
    authConfig(),
  )
  return Array.isArray(response?.data?.data) ? response.data.data : []
}
