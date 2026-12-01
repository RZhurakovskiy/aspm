import { httpServer } from "@/api/httpClient";
import { BASE_LOCATION, DEMO_MODE } from "@/config/appEnv";
import store from "@/store";
import { checkAppVersion } from "@/utils/checkAppVersion";
import Vue from "vue";
import Router from "vue-router";

Vue.use(Router);

// Программный push/replace, прерванный редиректом защитника маршрутов (например, при истёкшей
// сессии), отклоняет промис. Такие отклонения не ошибка; остальные ошибки пробрасываем как раньше.
const IGNORED_FAILURES = [
  Router.NavigationFailureType.redirected,
  Router.NavigationFailureType.cancelled,
  Router.NavigationFailureType.duplicated,
];

["push", "replace"].forEach((method) => {
  const original = Router.prototype[method];
  Router.prototype[method] = function (location, onComplete, onAbort) {
    if (onComplete || onAbort) {
      return original.call(this, location, onComplete, onAbort);
    }
    return original.call(this, location).catch((err) => {
      if (IGNORED_FAILURES.some((type) => Router.isNavigationFailure(err, type))) return err;
      return Promise.reject(err);
    });
  };
});

const isJssLocation = BASE_LOCATION === "Jss";
const isBorLocation = BASE_LOCATION === "Bor";
export const defaultLoginRouteName = isBorLocation ? "LoginBor" : "Login";
let hasShownAnimatedJssRouteLoader = false;
let jssRouteLoaderActive = false;

const router = new Router({
  mode: "history",
  base: process.env.BASE_URL,
  routes: [
    {
      path: "/login",
      name: "Login",
      component: () => import("@/views/Auth/LoginModern.vue"),
    },
    {
      path: "/login-bor",
      name: "LoginBor",
      component: () => import("@/views/Auth/LoginLegacy.vue"),
    },
    {
      path: "/login2",
      name: "Login2",
      component: () => import("@/views/Auth/Login2.vue"),
    },
    {
      path: "/NewUser",
      name: "NewUser",
      component: () => import("@/views/Auth/NewUser.vue"),
    },
    // **ANDON**
    {
      path: "/LayoutsList",
      name: "LayoutsList",
      component: () => import("@/views/Andon/LayoutsList.vue"),
    },
    {
      path: "/LayoutsGroup/LayoutsGroupToList/:id",
      name: "LayoutsGroupToList",
      component: () => import("@/views/Andon/LayoutsGroupToList.vue"),
    },
    {
      path: "/index.html",
      redirect: { name: "LayoutsList" },
    },
    {
      path: "/LayoutsList/AddNewLayout",
      name: "AddNewLayout",
      component: () => import("@/views/Andon/NewLayout.vue"),
    },
    {
      path: "/LayoutsList/ChoosenLayout/:id",
      name: "ChoosenLayout",
      component: () => import("@/views/Andon/ChoosenLayout.vue"),
    },
    {
      path: "/LayoutsList/ControlPoints/:id",
      name: "ControlPoints",
      component: () => import("@/views/Andon/ControlPoints.vue"),
    },
    {
      path: "/LayoutInterface/:id",
      name: "LayoutInterface",
      component: () => import("@/views/Andon/LayoutInterface.vue"),
    },
    {
      path: "/LayoutsList/WorkPlaceList/OperatorWorkPlace/:id",
      name: "OperatorWorkPlace",
      component: () => import("@/views/Andon/OperatorWorkPlace.vue"),
    },
    {
      path: "/LayoutsList/WorkPlaceList/:id",
      name: "WorkPlaceList",
      component: () => import("@/views/Andon/WorkPlaceList.vue"),
    },
    {
      path: "/Report",
      name: "Report",
      component: () => import("@/views/Andon/Report.vue"),
    },
    {
      path: "/PersonalList",
      name: "PersonalList",
      component: () => import("@/views/Andon/PersonalList.vue"),
    },
    {
      path: "/ProgressReport",
      name: "ProgressReport",
      component: () => import("@/views/Andon/ProgressReport.vue"),
    },
    {
      path: "/ShiftReportProgress",
      name: "ShiftReportProgress",
      component: () => import("@/views/Andon/ShiftReportProgress.vue"),
    },
    {
      path: "/ListDowntimeActions",
      name: "ListDowntimeActions",
      component: () => import("@/views/Andon/ListDowntimeActions.vue"),
    },
    {
      path: "/LayoutsGroup",
      name: "LayoutsGroup",
      component: () => import("@/views/Andon/LayoutsGroup.vue"),
    },
    {
      path: "/LayoutsGroup/SettingUpInformation/:id",
      name: "SettingUpInformation",
      component: () => import("@/views/Andon/SettingUpInformation.vue"),
    },
    {
      path: "/LayoutsGroup/CustomChoosenLayout/:id",
      name: "CustomChoosenLayout",
      component: () => import("@/views/Andon/CustomChoosenLayout.vue"),
    },
    {
      path: "/LayoutsGroup/ControlPointAudit/:id",
      name: "ControlPointAudit",
      component: () => import("@/views/Andon/ControlPointAuditView.vue"),
    },
    {
      path: "/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/ShiftInterface/:id",
      name: "ShiftInterface",
      component: () => import("@/views/Andon/ShiftInterface.vue"),
    },
    {
      path: "/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/ShiftInterfaceCopy/:id",
      name: "ShiftInterfaceCopy",
      alias:
        "/LayoutsList/WorkPlaceList/OperatorWorkPlace/ShiftInterfaceCopy/:id",
      component: () => import("@/views/Andon/ShiftInterfaceCopy.vue"),
    },
    {
      path: "/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/:id",
      name: "MasterReport",
      component: () => import("@/views/Andon/MasterReport.vue"),
    },
    {
      path: "/LayoutsList/WorkPlaceList/OperatorWorkPlace/RevisionNp/:id",
      name: "RevisionNp",
      component: () => import("@/views/Andon/RevisionNp.vue"),
    },
    {
      path: "/DefectsDataTable",
      name: "DefectsDataTable",
      component: () => import("@/views/Andon/DefectsDataTable.vue"),
    },
    {
      path: "/TechnicalLists",
      name: "TechnicalLists",
      component: () => import("@/views/Andon/TechnicalLists.vue"),
    },
    {
      path: "/TechnicalDrawingsBk",
      name: "TechnicalDrawingsBk",
      component: () => import("@/views/Andon/TechnicalDrawingsBk.vue"),
    },
    {
      path: "/InputControlMaterials",
      name: "InputControlMaterials",
      component: () => import("@/views/Andon/InputControlMaterials.vue"),
    },
    {
      path: "/DetailedInfo",
      name: "DetailedInfo",
      component: () => import("@/views/Andon/DetailedInfo.vue"),
    },
    {
      path: "/DownTimesAuto/:id",
      name: "DownTimesAuto",
      component: () => import("@/views/Andon/DownTimesAuto.vue"),
    },
    {
      path: "/PackingInstructions",
      name: "PackingInstructions",
      component: () => import("@/views/Andon/PackingInstructions.vue"),
    },
    {
      path: "/InstructionLibrary",
      name: "InstructionLibrary",
      component: () => import("@/views/Andon/InstructionLibrary.vue"),
    },
    {
      path: "/SoftwareList",
      name: "SoftwareList",
      component: () => import("@/views/Andon/SoftwareList.vue"),
    },
    {
      path: "/LayoutsList/WorkPlaceList/OperatorWorkPlace/DefectsList/:id",
      name: "DefectsList",
      component: () => import("@/views/Andon/DefectsList.vue"),
    },
    {
      // Новый объединённый экран «Наработка + Простои + Брак + Доработка»
      path: "/LayoutsList/WorkPlaceList/OperatorWorkPlace/ProductionPanel/:id",
      name: "ProductionPanel",
      component: () => import("@/views/Andon/ProductionPanel.vue"),
    },
    {
      path: "/AdministrationModelsArticles",
      name: "AdministrationModelsArticles",
      component: () => import("@/views/Andon/AdministrationModelsArticles.vue"),
    },
    {
      path: "/SystemInformation",
      name: "SystemInformation",
      component: () =>
        import("@/views/technical-information/SystemInformation.vue"),
    },
    {
      path: "/LogInfo",
      name: "LogInfo",
      component: () => import("@/views/technical-information/LogInfo.vue"),
    },
    {
      path: "/DefectsAdministration",
      name: "DefectsAdministration",
      component: () => import("@/views/Andon/DefectsAdministration.vue"),
    },
    {
      path: "/DowntimeAdministration",
      name: "DowntimeAdministration",
      component: () => import("@/views/Andon/DowntimeAdministration.vue"),
    },
    {
      path: "/ShiftSchedule",
      name: "ShiftSchedule",
      component: () => import("@/views/Andon/ShiftSchedule.vue"),
    },
    {
      // Печать этикеток через локальный драйвер принтера. Только по прямой ссылке — в меню нет
      path: "/LabelPrint",
      name: "LabelPrint",
      component: () => import("@/views/Andon/LabelPrint.vue"),
    },
    {
      path: "/not-found",
      name: "NotFound",
      component: () => import("@/views/Andon/NotFound.vue"),
    },
    {
      path: "/",
      redirect: { name: DEMO_MODE ? 'LayoutsList' : defaultLoginRouteName },
    },
    {
      path: "*",
      redirect: "/not-found",
    },
  ],
});

router.beforeEach(async (to, from, next) => {
  const isAuthRoute =
    to.name === "Login" || to.name === "Login2" || to.name === "LoginBor";

  if (isJssLocation && !isAuthRoute) {
    jssRouteLoaderActive = true;
    await store.dispatch("systemLoader/showLoader", {
      title: "Загрузка...",
      subtitle: "",
      showProgress: true,
      loaderVariant: "jss-global",
      animateLogo: !hasShownAnimatedJssRouteLoader,
    });
    await store.dispatch("systemLoader/updateProgress", 15);
    hasShownAnimatedJssRouteLoader = true;
  }

  if (isAuthRoute) {
    await store.dispatch("auth/clearUser");
    store.dispatch("updateInformer/reset");
    if (isJssLocation) {
      await store.dispatch("systemLoader/updateProgress", 100);
    }
    return next();
  }

  try {
    const response = await httpServer.post("/Auth/CheckAuth", {});
    const { role, fullname, expiresIn } = response.data;
    const flagDefectsAdmin = response.data.interfaces_access;
    await store.dispatch("auth/updateUser", {
      role,
      fullname,
      expiresIn,
      flagDefectsAdmin,
    });
    store.dispatch("updateInformer/evaluate", {
      missedReleases: response.data.missedReleases,
    });
    if (!DEMO_MODE) checkAppVersion();
    if (isJssLocation) {
      await store.dispatch("systemLoader/updateProgress", 75);
    }
    next();
  } catch (error) {
    await store.dispatch("auth/clearUser");
    if (isJssLocation) {
      await store.dispatch("systemLoader/updateProgress", 100);
    }

    if (to.name !== "Login" && to.name !== "LoginBor") {
      next({ name: defaultLoginRouteName });
    } else {
      next();
    }
  }
});

router.afterEach(() => {
  if (!isJssLocation || !jssRouteLoaderActive) {
    return;
  }

  const hideRouteLoader = () => {
    store.dispatch("systemLoader/updateProgress", 100);
    window.setTimeout(() => {
      store.dispatch("systemLoader/hideLoader");
    }, 120);
    jssRouteLoaderActive = false;
  };

  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(hideRouteLoader);
  });
});

// router.afterEach((to, from) => {
//   if (!sessionStorage.getItem('reloaded')) {
//     sessionStorage.setItem('reloaded', 'true')
//     window.location.reload()
//   } else {
//     sessionStorage.removeItem('reloaded')
//   }
// })

export default router;
