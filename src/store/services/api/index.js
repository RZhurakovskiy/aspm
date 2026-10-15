import {
  httpServer,
  httpServerBlob,
  httpServerMaitanence,
} from "@/api/httpClient";
import ControlPointsService from "./control-points/controlPointsService";
import MasterReportService from "./master-report/masterReportService";
import OperatorWorkplaceService from "./operator-workplace/operatorWorkplaceService";
import RevisionNpService from "./revision-np/revisionNpService";
import DefectsAdministrationService from "./second-level-defects/defectsAdministration";

import ShiftInterfaceService from "./shift-interface/shiftInterfaceService";
import WorkPlaceListService from "./work-place-list/workPlaceListService";

// новый сервис для объединенных интерфейсов
import ProductionPanelService from "./production-panel/productionPanelService";

export const shiftInterfaceApi = new ShiftInterfaceService(
  httpServer,
  httpServerBlob,
);

export const masterReportApi = new MasterReportService(
  httpServer,
  httpServerBlob,
);

export const operatorWorkplaceApi = new OperatorWorkplaceService(
  httpServer,
  httpServerMaitanence,
);

export const defectsAdministrationApi = new DefectsAdministrationService(
  httpServer,
);

export const controlPointsApi = new ControlPointsService(httpServer);

export const workPlaceListApi = new WorkPlaceListService(httpServer);

export const revisionNpApi = new RevisionNpService(httpServer);

export const productionPanelApi = new ProductionPanelService(
  httpServer,
  httpServerMaitanence,
);
