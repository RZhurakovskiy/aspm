import Vue from "vue";
import Vuex from "vuex";

import areaId from "./modules/areaId";
import auth from "./modules/auth";
import getModel2ShiftLite from "./modules/getModel2ShiftLite";
import projectInfo from "./modules/projectInfo";
import operatorsDialogView from "./modules/work-place-list/operatorsDialogView";
import revisionNp from "./modules/revision-np/revisionNp";
import controlPoints from "./modules/control-points/controlPoints";

import deleteModel from "./modules/shift-interface/deleteModel";
import getAreaListModelWork from "./modules/shift-interface/getAreaListModelWork";
import getAreasInDefects from "./modules/shift-interface/getAreasInDefects";
import getCircleIteration from "./modules/shift-interface/getCircleIteration";

import getPreviosModelShift from "./modules/master-report/getPreviosModelShift";
import calcModelShift from "./modules/shift-interface/calcModelShift";
import closeShift from "./modules/shift-interface/closeShift";
import deleteRelatedModel from "./modules/shift-interface/deleteRelatedModel";
import getCurrentModelData from "./modules/shift-interface/getCurrentModelData";
import getFileInstructionPdf from "./modules/shift-interface/getFileInstructionPdf";
import getFirstList from "./modules/shift-interface/getFirstList";
import getArticleBudgetDefaults from "./modules/shift-interface/getArticleBudgetDefaults";
import getModelByArticle from "./modules/shift-interface/getModelByArticle";
import getModelToShift from "./modules/shift-interface/getModelToShift";
import getModelToShiftPreview from "./modules/shift-interface/getModelToShiftPreview";
import getModelToShiftSAP from "./modules/shift-interface/getModelToShiftSAP";
import getModelWork from "./modules/shift-interface/getModelWork";
import getRelatedModelEdit from "./modules/shift-interface/getRelatedModelEdit";
import getRelatedModelNew from "./modules/shift-interface/getRelatedModelNew";
import getSettingsFormSpeed from "./modules/shift-interface/getSettingsFormSpeed";
import saveEditSettingsFormSpeed from "./modules/shift-interface/saveEditSettingsFormSpeed";
import saveFormСircleIteration from "./modules/shift-interface/saveFormСircleIteration";
import saveModelData from "./modules/shift-interface/saveModelData";
import saveСircleIteration from "./modules/shift-interface/saveСircleIteration";
import sendEmailReport from "./modules/shift-interface/sendEmailWorkGroup";
import updateModelData from "./modules/shift-interface/updateModelData";
import shiftInterfaceCopyDefects from "./modules/shift-interface/shiftInterfaceCopyDefects";
import shiftTimeDistribution from "./modules/shift-interface/shiftTimeDistribution";
// master-report
import getScrapToWeek from "./modules/master-report/getScrapToWeek";
import masterReport from "./modules/master-report/masterReport";
import statusArrayShiftBatch from "./modules/master-report/statusArrayShiftBatch";

import getDownTimeDay from "./modules/master-report/getDownTimeDay";

import addShift2Area from "./modules/master-report/addShift2Area";
import getDownTimePlanDay from "./modules/master-report/getDownTimePlanDay";
import getDownTimePlanShift from "./modules/master-report/getDownTimePlanShift";
import getDownTimePlanWeek from "./modules/master-report/getDownTimePlanWeek";
import getDownTimeShift from "./modules/master-report/getDownTimeShift";
import getDownTimeWeek from "./modules/master-report/getDownTimeWeek";
import getNrftDay from "./modules/master-report/getNrftDay";
import getNrftShift from "./modules/master-report/getNrftShift";
import getNrftWeek from "./modules/master-report/getNrftWeek";
import getScrapDay from "./modules/master-report/getScrapDay";
import getScrapShift from "./modules/master-report/getScrapShift";
import getScrapWeek from "./modules/master-report/getScrapWeek";
import insertPreviosModelShift from "./modules/master-report/insertPreviosModelShift";

// operator-workplace

import completeBatchInOut from "./modules/operator-workplace/completeBatchInOut";
import getModelWorkToFixWorkBatchStatus from "./modules/operator-workplace/getModelWorkToFixWorkBatchStatus";
import getProblemListByArea from "./modules/operator-workplace/getProblemListByArea";
import operatorWorkplaceActions from "./modules/operator-workplace/operatorWorkplaceActions";

// defects-administration
import addOneLevelDefects from "./modules/defects-administration/addOneLevelDefects";
import addSecondLevelDefects from "./modules/defects-administration/addSecondLevelDefects";
import deleteDefectSecondLevel from "./modules/defects-administration/deleteDefectSecondLevel";
import deleteOneLevelDefect from "./modules/defects-administration/deleteOneLevelDefect";
import editOneLevelDefect from "./modules/defects-administration/editOneLevelDefect";
import editSecondLevelDefects from "./modules/defects-administration/editSecondLevelDefects";
import getOneLevelDefects from "./modules/defects-administration/getOneLevelDefects";
import getSecondLevelDefects from "./modules/defects-administration/getSecondLevelDefects";

// control-points
import editDefectsArea from "./modules/control-points/editDefectsArea";
import getDefectsArea from "./modules/control-points/getDefectsArea";
// general-stores

import getAreaTitle from "./modules/general/getAreaTitle";
// state-ui
import stateModalWindow from "./modules/defects-administration/stateModalWindow";
import stateDialogSettings from "./modules/state-ui/stateDialogSettings";
import systemLoader from "./modules/state-ui/systemLoader";
import updateInformer from "./modules/state-ui/updateInformer";

//defects
import getTop16Defects from "./modules/operator-workplace/getTop16Defects";

// production-panel (новый объединённый экран Наработка/Простои/Брак/Доработка)
import addCommentDowntime from "./modules/production-panel/addCommentDowntime";
import cancelLastDefect from "./modules/production-panel/cancelLastDefect";
import cancelMaintProblem from "./modules/production-panel/cancelMaintProblem";
import changeDowntimeStatus from "./modules/production-panel/changeDowntimeStatus";
import completeWorkBatch from "./modules/production-panel/completeWorkBatch";
// NB: файл называется getAreaTitle.js (по конвенции - один экшен на файл в своей папке),
// но импорт и регистрация переименованы в getProductionPanelAreaTitle - в сторе уже есть
// не связанный с этим экраном модуль general/getAreaTitle под тем же именем.
import getProductionPanelAreaTitle from "./modules/production-panel/getAreaTitle";
import getDefectsCatalog from "./modules/production-panel/getDefectsCatalog";
import getDowntimesList from "./modules/production-panel/getDowntimesList";
import getEquipmentsListStruct from "./modules/production-panel/getEquipmentsListStruct";
import getModelProductionData from "./modules/production-panel/getModelProductionData";
import getShiftDowntimeTotals from "./modules/production-panel/getShiftDowntimeTotals";
import getShiftTimelineData from "./modules/production-panel/getShiftTimelineData";
import getWorkBatchStatus from "./modules/production-panel/getWorkBatchStatus";
import getWorkersByPosition from "./modules/production-panel/getWorkersByPosition";
import maintProblem from "./modules/production-panel/maintProblem";
import registerDefect from "./modules/production-panel/registerDefect";
import registerMassDefect from "./modules/production-panel/registerMassDefect";
import saveAutoDowntime from "./modules/production-panel/saveAutoDowntime";
import saveAutoDtWorkPlace from "./modules/production-panel/saveAutoDtWorkPlace";
import saveRootCauseAndMaintData from "./modules/production-panel/saveRootCauseAndMaintData";
import setTimeMainStart from "./modules/production-panel/setTimeMainStart";
import setTimeMainWait from "./modules/production-panel/setTimeMainWait";
import startWorkBatch from "./modules/production-panel/startWorkBatch";
import updateStatusActivityArea from "./modules/production-panel/updateStatusActivityArea";
Vue.use(Vuex);

export default new Vuex.Store({
  modules: {
    auth,
    areaId,
    projectInfo,
    getModel2ShiftLite,
    operatorsDialogView,
    revisionNp,
    controlPoints,

    // shift-interface
    getModelToShift,
    getModelToShiftPreview,
    getAreasInDefects,
    getModelByArticle,
    saveModelData,
    getAreaListModelWork,

    getRelatedModelNew,
    getRelatedModelEdit,
    deleteModel,
    sendEmailReport,
    getCircleIteration,
    getModelWork,
    updateModelData,
    shiftInterfaceCopyDefects,
    shiftTimeDistribution,
    getFirstList,
    getArticleBudgetDefaults,
    getModelToShiftSAP,
    getSettingsFormSpeed,
    saveEditSettingsFormSpeed,
    saveСircleIteration,
    saveFormСircleIteration,
    getCurrentModelData,
    deleteRelatedModel,
    getFileInstructionPdf,
    closeShift,
    // master-report
    masterReport,
    statusArrayShiftBatch,
    getScrapToWeek,
    stateDialogSettings,
    getDownTimeWeek,
    getDownTimeDay,
    getDownTimeShift,
    getDownTimePlanWeek,
    getDownTimePlanDay,
    getDownTimePlanShift,

    getScrapWeek,
    getScrapDay,
    getScrapShift,

    getNrftWeek,
    getNrftDay,
    getNrftShift,
    getPreviosModelShift,
    addShift2Area,
    insertPreviosModelShift,
    calcModelShift,

    // operator-workplace
    getModelWorkToFixWorkBatchStatus,
    completeBatchInOut,
    getProblemListByArea,
    operatorWorkplaceActions,

    // defects-administration
    getOneLevelDefects,
    editSecondLevelDefects,
    editOneLevelDefect,
    deleteDefectSecondLevel,
    deleteOneLevelDefect,
    addOneLevelDefects,
    getSecondLevelDefects,
    addSecondLevelDefects,

    // control-points
    getDefectsArea,
    editDefectsArea,

    // general-stores
    getAreaTitle,

    //defects
    getTop16Defects,

    // production-panel
    getWorkBatchStatus,
    startWorkBatch,
    completeWorkBatch,
    getDowntimesList,
    changeDowntimeStatus,
    getDefectsCatalog,
    registerDefect,
    registerMassDefect,
    cancelLastDefect,
    maintProblem,
    setTimeMainWait,
    setTimeMainStart,
    saveRootCauseAndMaintData,
    cancelMaintProblem,
    addCommentDowntime,
    getProductionPanelAreaTitle,
    getShiftDowntimeTotals,
    getShiftTimelineData,
    getModelProductionData,
    saveAutoDowntime,
    saveAutoDtWorkPlace,
    getWorkersByPosition,
    getEquipmentsListStruct,
    updateStatusActivityArea,

    // ui-states
    stateModalWindow,
    systemLoader,
    updateInformer,
  },
});
