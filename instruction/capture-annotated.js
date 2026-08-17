/**
 * Снимки для инструкции с рамками/подписями на кнопках.
 * Логин: ANDON_USER / ANDON_PASS. Страницу входа не снимаем.
 *
 *   set ANDON_USER=...
 *   set ANDON_PASS=...
 *   node instruction/capture-annotated.js
 */
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer-core");

const BASE = process.env.ANDON_URL || "http://localhost:8080";
const USER = process.env.ANDON_USER;
const PASS = process.env.ANDON_PASS;
const OUT = path.join(__dirname, "md", "screenshots");

const CHROME_CANDIDATES = [
  process.env.PUPPETEER_EXECUTABLE_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
].filter(Boolean);

function findBrowser() {
  const found = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
  if (!found) throw new Error("Chrome/Edge not found");
  return found;
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function clickText(page, text) {
  return page.evaluate((text) => {
    const norm = (s) => (s || "").replace(/\s+/g, " ").trim();
    const els = Array.from(
      document.querySelectorAll(
        "button, .v-btn, .add-button, .init-group-shift-btn, [role='button'], .v-list-item, a",
      ),
    );
    const el = els.find((e) => {
      const t = norm(e.innerText || e.textContent);
      const title = e.getAttribute("title") || "";
      return t.includes(text) || title.includes(text);
    });
    if (!el) return false;
    el.click();
    return true;
  }, text);
}

async function safeShot(name, fn) {
  try {
    await fn();
  } catch (err) {
    console.log("skip", name, String(err.message || err).split("\n")[0]);
  }
}

async function overlay(page, marks) {
  await page.evaluate((marks) => {
    document.getElementById("andon-guide-overlay")?.remove();
    const root = document.createElement("div");
    root.id = "andon-guide-overlay";
    root.setAttribute(
      "style",
      "position:fixed;inset:0;pointer-events:none;z-index:2147483647",
    );
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute(
      "style",
      "position:absolute;left:0;top:0;width:100%;height:100%",
    );
    const defs = document.createElementNS(svgNS, "defs");
    defs.innerHTML =
      '<marker id="andon-arrow" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="#e53935"/></marker>';
    svg.appendChild(defs);
    root.appendChild(svg);
    document.body.appendChild(root);

    const rectOf = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      return el.getBoundingClientRect();
    };

    marks.forEach((mark, i) => {
      const els = mark.all
        ? Array.from(document.querySelectorAll(mark.selector))
        : [document.querySelector(mark.selector)].filter(Boolean);
      els.forEach((el, j) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return;
        const box = document.createElement("div");
        box.setAttribute(
          "style",
          `position:absolute;left:${r.left - 5}px;top:${r.top - 5}px;` +
            `width:${r.width + 10}px;height:${r.height + 10}px;` +
            "border:3px solid #e53935;border-radius:8px;" +
            "box-shadow:0 0 0 3px rgba(229,57,53,0.18)",
        );
        root.appendChild(box);
        if (mark.label && (j === 0 || mark.labelEach)) {
          const label = document.createElement("div");
          label.textContent = mark.label || String(i + 1);
          const labTop = r.top - 30 < 4 ? r.bottom + 8 : r.top - 30;
          label.setAttribute(
            "style",
            `position:absolute;left:${Math.max(4, r.left)}px;top:${labTop}px;` +
              "background:#e53935;color:#fff;font:700 13px/1.2 'Segoe UI',Arial,sans-serif;" +
              "padding:5px 8px;border-radius:4px;white-space:nowrap;max-width:360px",
          );
          root.appendChild(label);
        }
        if (mark.arrow && j === 0) {
          const x1 = r.left + r.width / 2;
          const y1 = r.top + r.height / 2;
          const x2 = x1 + (mark.arrow.dx || 90);
          const y2 = y1 + (mark.arrow.dy || 50);
          const line = document.createElementNS(svgNS, "line");
          line.setAttribute("x1", String(x1));
          line.setAttribute("y1", String(y1));
          line.setAttribute("x2", String(x2));
          line.setAttribute("y2", String(y2));
          line.setAttribute("stroke", "#e53935");
          line.setAttribute("stroke-width", "4");
          line.setAttribute("marker-end", "url(#andon-arrow)");
          svg.appendChild(line);
          if (mark.arrow.label) {
            const al = document.createElement("div");
            al.textContent = mark.arrow.label;
            al.setAttribute(
              "style",
              `position:absolute;left:${x2 + 6}px;top:${y2 - 10}px;` +
                "background:#e53935;color:#fff;font:700 13px/1.2 'Segoe UI',Arial,sans-serif;" +
                "padding:5px 8px;border-radius:4px;white-space:nowrap",
            );
            root.appendChild(al);
          }
        }
      });
    });
  }, marks);
}

async function clearOverlay(page) {
  await page.evaluate(() =>
    document.getElementById("andon-guide-overlay")?.remove(),
  );
}

async function shot(page, name, marks) {
  const file = path.join(OUT, name);
  if (process.env.SKIP_EXISTING === "1" && fs.existsSync(file)) {
    console.log("exists", name);
    return;
  }
  if (marks && marks.length) await overlay(page, marks);
  await wait(200);
  await page.screenshot({ path: file, fullPage: false });
  console.log("saved", name);
  await clearOverlay(page);
}

async function login(page) {
  await page.goto(BASE + "/login", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("button.login-card__submit", { timeout: 20000 });
  const userSel = "input.login-card__field:not(.login-card__field--password)";
  const passSel =
    "input.login-card__field--password, input.login-card__field[type='password']";
  await page.click(userSel, { clickCount: 3 });
  await page.type(userSel, USER, { delay: 15 });
  await page.click(passSel, { clickCount: 3 });
  await page.type(passSel, PASS, { delay: 15 });
  await page.click("button.login-card__submit");
  await page.waitForFunction(
    () => !window.location.pathname.toLowerCase().includes("login"),
    { timeout: 40000 },
  );
  await wait(1500);
  console.log("afterLogin=", page.url());
}

async function firstLayoutId(page) {
  await page.goto(BASE + "/LayoutsList/", { waitUntil: "networkidle2" });
  await page.waitForSelector(".layout-card", { timeout: 20000 });
  await wait(800);
  return page.evaluate(() => {
    const walk = (vm) => {
      if (!vm) return null;
      const list = vm.layouts_list || (vm.$data && vm.$data.layouts_list);
      if (Array.isArray(list) && list[0] && list[0].id != null) {
        return String(list[0].id);
      }
      for (const kid of vm.$children || []) {
        const found = walk(kid);
        if (found) return found;
      }
      return null;
    };
    const root = document.querySelector("#app");
    return walk(root && root.__vue__);
  });
}

async function firstGroupId(page) {
  await page.goto(BASE + "/LayoutsGroup/", { waitUntil: "networkidle2" });
  await wait(1200);
  return page.evaluate(() => {
    const walk = (vm) => {
      if (!vm) return null;
      const list =
        vm.parent_layouts ||
        vm.layouts_group_list ||
        vm.layoutsGroup ||
        (vm.$data &&
          (vm.$data.parent_layouts ||
            vm.$data.layouts_group_list ||
            vm.$data.group_list));
      if (Array.isArray(list) && list[0] && list[0].id != null) {
        return String(list[0].id);
      }
      for (const kid of vm.$children || []) {
        const found = walk(kid);
        if (found) return found;
      }
      return null;
    };
    const root = document.querySelector("#app");
    return walk(root && root.__vue__);
  });
}

async function main() {
  if (!USER || !PASS) {
    throw new Error("Задайте ANDON_USER и ANDON_PASS в окружении.");
  }
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({
    headless: true,
    executablePath: findBrowser(),
    defaultViewport: { width: 1440, height: 900 },
    args: ["--lang=ru-RU"],
  });
  const page = await browser.newPage();
  page.setDefaultTimeout(40000);

  await login(page);
  const layoutId = await firstLayoutId(page);
  console.log("layoutId=", layoutId);

  await page.goto(BASE + "/LayoutsList/", { waitUntil: "networkidle2" });
  await wait(800);
  await page.click('.app-nav__item-trigger');
  await wait(400);
  await shot(page, "00-1-top-menu.png", [
    { selector: ".app-nav__item-trigger" },
    { selector: ".app-nav__panel-item" },
  ]);

  await page.click(".app-nav__account-trigger");
  await wait(400);
  await shot(page, "00-2-account-menu.png", [
    { selector: ".app-nav__account-trigger" },
    { selector: ".app-nav__panel--account .app-nav__panel-item" },
  ]);

  await page.mouse.click(10, 10);
  await wait(200);
  const burger = await page.$(".burger-button");
  if (burger) {
    await burger.click();
    await wait(500);
    await shot(page, "00-3-sidebar.png", [
      { selector: ".burger-button" },
      { selector: ".sidebar" },
    ]);
    await burger.click();
    await wait(200);
  }

  await page.click(".app-nav__library");
  await wait(1200);
  await shot(page, "00-4-instruction-library.png", [
    { selector: ".instruction-library__list" },
    { selector: ".instruction-library__viewer" },
  ]);
  const dlAll = await page.$(".instruction-library__download-all");
  if (dlAll) {
    await shot(page, "00-5-instruction-library-download-all.png", [
      { selector: ".instruction-library__download-all", label: "Скачать всё" },
    ]);
  }

  await page.goto(BASE + "/LayoutsList/", { waitUntil: "networkidle2" });
  await wait(800);
  await shot(page, "10-1-layouts-list.png", [
    { selector: ".layout-card", label: "Карточка табло" },
  ]);
  await shot(page, "10-2-layout-card-buttons.png", [
    {
      selector: ".layout-card:first-child .layout-card__action-btn",
      all: true,
      label: "Нажмите нужную кнопку",
    },
  ]);

  if (layoutId) {
    await page.goto(BASE + "/LayoutsList/ChoosenLayout/" + layoutId, {
      waitUntil: "networkidle2",
    });
    await wait(1500);
    await shot(page, "12-1-choosen-layout-overview.png", [
      { selector: ".layout-image, .layout-wrapper img, img.layout-image", label: "Схема" },
    ]);
    const pencil = await page.$(".edit-mode-button");
    if (pencil) {
      await pencil.click();
      await wait(600);
      await shot(page, "12-3-choosen-layout-edit-mode.png", [
        { selector: ".edit-mode-button", label: "Сохранить" },
        {
          selector: ".status-icon, .station-content, .icon-wrapper",
          label: "Точка",
          arrow: { dx: 110, dy: 40, label: "Перетащите сюда" },
        },
      ]);
    }

    await page.goto(BASE + "/LayoutsList/ControlPoints/" + layoutId, {
      waitUntil: "networkidle2",
    });
    await wait(1200);
    await shot(page, "14-1-control-points-overview.png", [
      { selector: ".card.mt-5.logo", label: "Карточка точки" },
    ]);

    await page.goto(BASE + "/LayoutsList/WorkPlaceList/" + layoutId, {
      waitUntil: "networkidle2",
    });
    await wait(1200);
    await shot(page, "15-1-workplace-list.png", [
      { selector: ".v-card", label: "Плитка участка" },
    ]);

    await page.goto(BASE + "/LayoutInterface/" + layoutId, {
      waitUntil: "networkidle2",
    });
    await wait(1200);
    await shot(page, "13-1-layout-interface-overview.png", [
      { selector: ".toolbar-btn--confirm", label: "ПОДТВЕРДИТЬ" },
      { selector: ".layout-image-main", label: "Нажмите на схему" },
    ]);
    const img = await page.$(".layout-image-main");
    if (img) {
      const box = await img.boundingBox();
      if (box) {
        await page.mouse.click(box.x + box.width * 0.35, box.y + box.height * 0.4);
        await wait(500);
        await shot(page, "13-2-new-point-marker.png", [
          { selector: ".selected-point", label: "Новая точка" },
        ]);
        await clickText(page, "ПОДТВЕРДИТЬ");
        await wait(800);
        await shot(page, "13-3-add-control-point-dialog.png", [
          { selector: ".v-dialog--active, .v-dialog", label: "Карточка точки" },
        ]);
        await clickText(page, "ОТМЕНА");
        await wait(300);
        await clickText(page, "ОТМЕНА");
        await wait(400);
      }
    }
  }

  await safeShot("11-1", async () => {
    await page.goto(BASE + "/LayoutsList/AddNewLayout", {
      waitUntil: "networkidle2",
    });
    await wait(800);
    await shot(page, "11-1-new-layout-preview.png", [
      { selector: ".v-file-input, .v-text-field", label: "Выберите изображение" },
    ]);
  });

  await safeShot("12-2", async () => {
    if (!layoutId) return;
    await page.goto(BASE + "/LayoutsList/ChoosenLayout/" + layoutId, {
      waitUntil: "networkidle2",
    });
    await wait(1200);
    const icon = await page.$(".status-icon, .icon-wrapper img, .icon-wrapper");
    if (icon) {
      await icon.hover();
      await wait(500);
      await shot(page, "12-2-choosen-layout-tooltip.png", [
        { selector: ".v-tooltip__content, .v-tooltip__content.menuable__content__active", label: "Название участка" },
      ]);
    }
  });

  await safeShot("control-panels", async () => {
    if (!layoutId) return;
    await page.goto(BASE + "/LayoutsList/ControlPoints/" + layoutId, {
      waitUntil: "networkidle2",
    });
    await wait(1000);
    const dt = await page.$('[title="Типы простоев"]');
    if (dt) {
      await dt.click();
      await wait(700);
      await shot(page, "14-2-downtime-types-panel.png", [
        { selector: ".card.mt-5.logo", label: "Типы простоев" },
      ]);
      const gear = await page.$('[title="Добавить настройку"], [title="Список настроек"]');
      if (gear) {
        await gear.click();
        await wait(600);
        await shot(page, "14-10-downtime-options-dialog.png", [
          { selector: ".v-dialog--active", label: "Список настроек" },
        ]);
        await page.keyboard.press("Escape");
        await wait(300);
      }
      if (await clickText(page, "Добавить")) {
        await wait(500);
        await shot(page, "14-9-add-downtime-type-dialog.png", [
          { selector: ".v-dialog--active", label: "Новый тип простоя" },
        ]);
        await page.keyboard.press("Escape");
        await wait(300);
      }
    }
    const resp = await page.$('[title="Ответственный"]');
    if (resp) {
      await resp.click();
      await wait(600);
      await shot(page, "14-3-responsible-panel.png", [
        { selector: ".card.mt-5.logo", label: "Ответственный" },
      ]);
    }
    const def = await page.$('[title="Типы дефектов"]');
    if (def) {
      await def.click();
      await wait(600);
      await shot(page, "14-5-defect-types-panel.png", [
        { selector: ".card.mt-5.logo", label: "Типы дефектов" },
      ]);
      if (await clickText(page, "Настроить отображение")) {
        await wait(500);
        await shot(page, "14-12-defects-display-settings.png", [
          { selector: ".card.mt-5.logo", label: "Отображение дефектов" },
        ]);
      }
      if (await clickText(page, "топ 16")) {
        await wait(500);
        await shot(page, "14-13-defects-top16.png", [
          { selector: ".card.mt-5.logo", label: "Топ 16" },
        ]);
      }
    }
    const mail = await page.$('[title="Рассылка"]');
    if (mail) {
      await mail.click();
      await wait(600);
      await shot(page, "14-6-mailing-panel.png", [
        { selector: ".card.mt-5.logo", label: "Рассылка" },
      ]);
    }
    const hours = await page.$('[title="Время смены"]');
    if (hours) {
      await hours.click();
      await wait(600);
      await shot(page, "14-7-shift-hours-panel.png", [
        { selector: ".card.mt-5.logo", label: "Время смены" },
      ]);
    }
    if (await clickText(page, "Настройки")) {
      await wait(700);
      await shot(page, "14-17-edit-structure-dialog.png", [
        { selector: ".v-dialog--active", label: "Структура участка" },
      ]);
      await page.keyboard.press("Escape");
      await wait(300);
    }
    if (await clickText(page, "Удалить")) {
      await wait(500);
      await shot(page, "14-8-delete-point-dialog.png", [
        { selector: ".v-dialog--active", label: "Подтверждение" },
      ]);
      await clickText(page, "Отменить");
      await wait(300);
    }
  });

  await safeShot("workplace-dialogs", async () => {
    if (!layoutId) return;
    await page.goto(BASE + "/LayoutsList/WorkPlaceList/" + layoutId, {
      waitUntil: "networkidle2",
    });
    await wait(1000);
    const opsBtn = await page.$(".init-group-shift-btn");
    if (opsBtn) {
      await opsBtn.click();
      await wait(1800);
      await shot(page, "15-2-operators-dialog.png", [
        { selector: ".v-dialog--active, .operators-dialog-content", label: "Расстановка операторов" },
      ]);
      const help = await page.$("#tour-operators-help");
      if (help) {
        await help.click();
        await wait(400);
        await shot(page, "15-3-operators-dialog-help-menu.png", [
          { selector: ".operators-help-menu", label: "Справка" },
        ]);
      }
      const details = await page.$("text/Посмотреть детали");
      if (await clickText(page, "Посмотреть детали смены")) {
        await wait(800);
        await shot(page, "15-5-shift-details-panel.png", [
          { selector: ".v-navigation-drawer, .v-dialog--active", label: "Детали смены" },
        ]);
      }
      await page.keyboard.press("Escape");
      await wait(400);
    }
    const groupBtns = await page.$$(".init-group-shift-btn");
    if (groupBtns[2]) {
      await groupBtns[2].click();
      await wait(800);
      await shot(page, "15-4-group-open-shift-dialog.png", [
        { selector: ".v-dialog--active", label: "Групповое открытие смен" },
      ]);
      await clickText(page, "Отменить");
      await wait(300);
    }
    if (await clickText(page, "Групповое пересмотр НП")) {
      await wait(1200);
      await shot(page, "24-1-revision-np.png", [
        { selector: ".v-data-table, table", label: "Журнал НП" },
      ]);
      if (await clickText(page, "Показать фильтры")) {
        await wait(400);
        await shot(page, "24-2-filters-panel.png", [
          { selector: ".v-expansion-panel, .filters, .v-card", label: "Фильтры" },
        ]);
      }
      if (await clickText(page, "Добавление в ручной журнал")) {
        await wait(500);
        await shot(page, "24-3-add-journal-dialog.png", [
          { selector: ".v-dialog--active", label: "Ручной журнал НП" },
        ]);
        await page.keyboard.press("Escape");
      }
    }
  });

  await page.goto(BASE + "/LayoutsGroup/", { waitUntil: "networkidle2" });
  await wait(1200);
  const hasGroup = (await page.$$(".layout-card")).length > 0;
  if (hasGroup) {
    await shot(page, "16-1-layouts-group.png", [
      { selector: ".layout-card", label: "Карточка группы" },
    ]);
    await shot(page, "16-7-group-card-buttons.png", [
      {
        selector: ".layout-card:first-child .layout-card__action-btn",
        all: true,
        label: "Кнопки группы",
      },
    ]);
    const createBtn = await page.$(".add-button");
    if (createBtn) {
      await createBtn.click();
      await wait(600);
      await shot(page, "16-2-create-group-dialog.png", [
        { selector: ".v-dialog--active", label: "Создание группы" },
      ]);
      await page.keyboard.press("Escape");
      await wait(300);
    }
    const editIcon = await page.$(".layout-card__edit-icon");
    if (editIcon) {
      await editIcon.click();
      await wait(600);
      await shot(page, "16-3-edit-group-dialog.png", [
        { selector: ".v-dialog--active", label: "Редактирование" },
      ]);
      await page.keyboard.press("Escape");
      await wait(300);
    }
  }

  const groupId = await firstGroupId(page);
  console.log("groupId=", groupId);
  if (groupId) {
    await safeShot("16-4", async () => {
      await page.goto(BASE + "/LayoutsGroup/CustomChoosenLayout/" + groupId, {
        waitUntil: "networkidle2",
      });
      await wait(1200);
      await shot(page, "16-4-custom-choosen-layout.png", [
        { selector: ".layout-image, img.layout-image", label: "Схема группы" },
      ]);
      const pencil = await page.$(".edit-mode-button");
      if (pencil) {
        await pencil.click();
        await wait(500);
        await shot(page, "16-5-custom-choosen-layout-edit-mode.png", [
          { selector: ".edit-mode-button", label: "Сохранить" },
          {
            selector: ".status-icon, .icon-wrapper",
            label: "Точка",
            arrow: { dx: 90, dy: 40, label: "Перетащите сюда" },
          },
        ]);
      }
      const lamp = await page.$(".control-point-confirmations-button");
      if (lamp) {
        await lamp.click();
        await wait(600);
        await shot(page, "16-6-pending-confirmations-panel.png", [
          { selector: ".v-dialog--active", label: "Заявки" },
        ]);
        await page.keyboard.press("Escape");
      }
    });
    await safeShot("17-1", async () => {
      await page.goto(BASE + "/LayoutsGroup/SettingUpInformation/" + groupId, {
        waitUntil: "networkidle2",
      });
      await wait(1000);
      await shot(page, "17-1-setting-up-information.png", [
        { selector: ".v-card", label: "Настройка ИТ" },
      ]);
      if (await clickText(page, "Добавить контрольную точку")) {
        await wait(700);
        await shot(page, "17-2-add-control-point-scheme.png", [
          { selector: ".v-dialog--active", label: "Задание точки" },
        ]);
        await page.keyboard.press("Escape");
      }
    });
    await safeShot("18-1", async () => {
      await page.goto(BASE + "/LayoutsGroup/ControlPointAudit/" + groupId, {
        waitUntil: "networkidle2",
      });
      await wait(1000);
      await shot(page, "18-1-control-point-audit.png", [
        { selector: ".audit-table, table", label: "Журнал заявок" },
      ]);
      if (await clickText(page, "Все статусы")) {
        await wait(400);
        await shot(page, "18-2-status-filter-open.png", [
          { selector: ".custom-select", label: "Фильтр статуса" },
        ]);
        await page.keyboard.press("Escape");
      }
      const expand = await page.$(".expand-button");
      if (expand) {
        await expand.click();
        await wait(700);
        await shot(page, "18-3-trail-expanded.png", [
          { selector: ".trail-list, .trail-row", label: "Хронология" },
        ]);
      }
    });
    await safeShot("19-1", async () => {
      await page.goto(BASE + "/LayoutsGroup/LayoutsGroupToList/" + groupId, {
        waitUntil: "networkidle2",
      });
      await wait(900);
      await shot(page, "19-1-layouts-group-to-list.png", [
        { selector: ".layout-card", label: "Табло в группе" },
      ]);
      if (await clickText(page, "Добавить лейаут")) {
        await wait(500);
        await shot(page, "19-2-add-layout-to-group.png", [
          { selector: ".v-dialog--active", label: "Добавить табло" },
        ]);
        await page.keyboard.press("Escape");
      }
    });
  }

  await safeShot("docs-search", async () => {
    await page.goto(BASE + "/TechnicalLists/", { waitUntil: "networkidle2" });
    await wait(600);
    const inp = await page.$("input[type='text'], .v-autocomplete input");
    if (inp) {
      await inp.click();
      await inp.type("сте", { delay: 40 });
      await wait(800);
      await shot(page, "30-2-search-suggestions.png", [
        { selector: ".v-autocomplete__content, .v-menu__content", label: "Подсказки" },
      ]);
    }
  });

  await page.goto(BASE + "/TechnicalLists/", { waitUntil: "networkidle2" });
  await wait(800);
  await shot(page, "30-1-technical-lists-empty.png", [
    { selector: ".v-autocomplete, input", label: "Введите название или артикул" },
  ]);

  await page.goto(BASE + "/PackingInstructions/", { waitUntil: "networkidle2" });
  await wait(800);
  await shot(page, "31-1-packing-instructions-empty.png", [
    { selector: ".v-autocomplete, input", label: "Введите название файла" },
  ]);

  await page.goto(BASE + "/TechnicalDrawingsBk/", { waitUntil: "networkidle2" });
  await wait(800);
  await shot(page, "32-1-input-control-empty.png", [
    { selector: ".v-autocomplete, input", label: "Введите название файла" },
  ]);

  const pagesPlain = [
    ["/Report", "40-1-report-downtimes-overview.png", "Отчёт по простоям"],
    ["/ProgressReport", "41-1-progress-report-empty.png", "Отчёт по наработкам"],
    ["/ListDowntimeActions", "42-1-list-downtime-actions.png", "Действия по простоям"],
    ["/NewUser", "50-1-users-list.png", "Пользователи"],
    ["/DefectsAdministration", "51-1-defects-administration.png", "Дефекты"],
    ["/AdministrationModelsArticles", "52-1-models-articles.png", "Модели"],
    ["/PersonalList", "53-1-personal-list.png", "Персонал"],
    ["/SystemInformation", "54-1-system-information.png", "Система"],
    ["/LogInfo", "55-1-log-info.png", "Логи"],
    ["/ShiftSchedule", "56-1-shift-schedule.png", "Смены"],
  ];
  for (const row of pagesPlain) {
    await safeShot(row[1], async () => {
      await page.goto(BASE + row[0], { waitUntil: "networkidle2" });
      await wait(900);
      await shot(page, row[1], [{ selector: "main, .v-card, .v-data-table", label: row[2] }]);
    });
  }

  await safeShot("50-2", async () => {
    await page.goto(BASE + "/NewUser", { waitUntil: "networkidle2" });
    await wait(600);
    const add = await page.$(".add-button");
    if (add) await add.click();
    await wait(600);
    await shot(page, "50-2-add-user-dialog.png", [
      { selector: ".v-dialog--active", label: "Новый пользователь" },
    ]);
    await page.keyboard.press("Escape");
  });
  await safeShot("51-2", async () => {
    await page.goto(BASE + "/DefectsAdministration", { waitUntil: "networkidle2" });
    await wait(600);
    const add = await page.$(".add-button");
    if (add) await add.click();
    await wait(600);
    await shot(page, "51-2-add-defect-dialog.png", [
      { selector: ".v-dialog--active", label: "Новый дефект" },
    ]);
    await page.keyboard.press("Escape");
  });
  await safeShot("52-2", async () => {
    await page.goto(BASE + "/AdministrationModelsArticles", {
      waitUntil: "networkidle2",
    });
    await wait(600);
    const add = await page.$(".add-button");
    if (add) await add.click();
    await wait(600);
    await shot(page, "52-2-add-model-dialog.png", [
      { selector: ".v-dialog--active", label: "Модель и артикул" },
    ]);
    await page.keyboard.press("Escape");
  });
  await safeShot("53-2", async () => {
    await page.goto(BASE + "/PersonalList", { waitUntil: "networkidle2" });
    await wait(600);
    const add = await page.$(".add-button");
    if (add) await add.click();
    await wait(600);
    await shot(page, "53-2-add-employee-dialog.png", [
      { selector: ".v-dialog--active", label: "Новый сотрудник" },
    ]);
    await page.keyboard.press("Escape");
  });

  await safeShot("master", async () => {
    if (!layoutId) return;
    await page.goto(BASE + "/LayoutsList/WorkPlaceList/" + layoutId, {
      waitUntil: "networkidle2",
    });
    await wait(1000);
    const tile = await page.$(".workplace-link");
    if (!tile) return;
    await tile.click();
    await wait(2000);
    await shot(page, "20-1-overview.png", []);
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll("button, .v-btn")).find(
        (e) => /НАРАБОТКА/.test(e.innerText || ""),
      );
      if (btn) btn.click();
    });
    await wait(800);
    await shot(page, "20-4-production-output-dialog.png", [
      { selector: ".v-dialog--active", label: "НАРАБОТКА" },
    ]);
    await page.keyboard.press("Escape");
    await wait(400);
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll("button, .v-btn")).find(
        (e) => /ОТЧЁТ МАСТЕРА|ОТЧЕТ МАСТЕРА/.test(e.innerText || ""),
      );
      if (btn) btn.click();
    });
    await wait(2000);
    await shot(page, "23-1-master-report.png", [
      { selector: "table, .v-data-table", label: "Отчёт мастера" },
    ]);
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll("button, .v-btn")).find(
        (e) => /открыть смену/i.test(e.innerText || ""),
      );
      if (btn) btn.click();
    });
    await wait(600);
    await shot(page, "23-2-open-shift-dialog.png", [
      { selector: ".v-dialog--active", label: "Открытие смены" },
    ]);
    await page.keyboard.press("Escape");
    await wait(300);
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll("button, .v-btn")).find(
        (e) => /показать открытые смены/i.test(e.innerText || ""),
      );
      if (btn) btn.click();
    });
    await wait(600);
    await shot(page, "23-3-open-shift-window.png", [
      { selector: ".v-dialog--active", label: "Открытые смены" },
    ]);
    await page.keyboard.press("Escape");
  });

  await safeShot("90-1", async () => {
    await page.goto(BASE + "/this-page-does-not-exist-andon", {
      waitUntil: "networkidle2",
    });
    await wait(600);
    await shot(page, "90-1-not-found.png", []);
  });

  await page.goto(BASE + "/LayoutsList/", { waitUntil: "networkidle2" });
  await wait(400);
  const verBtn = await page.$(".app-version-badge");
  if (verBtn) {
    await verBtn.click();
    await wait(800);
    await shot(page, "00-7-releases-dialog.png", [
      { selector: ".app-version-badge", label: "Версия" },
    ]);
  }

  await browser.close();
  console.log("done");
}

main().catch((err) => {
  console.error("FATAL", err);
  process.exit(1);
});
