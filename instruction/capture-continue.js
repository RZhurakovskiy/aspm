/**
 * Досъёмка недостающих кадров. Пропускает уже существующие PNG.
 *   node instruction/capture-continue.js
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
    svg.innerHTML =
      '<defs><marker id="andon-arrow" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="#e53935"/></marker></defs>';
    root.appendChild(svg);
    document.body.appendChild(root);
    marks.forEach((mark) => {
      const els = mark.all
        ? Array.from(document.querySelectorAll(mark.selector))
        : [document.querySelector(mark.selector)].filter(Boolean);
      els.forEach((el, j) => {
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return;
        const box = document.createElement("div");
        box.setAttribute(
          "style",
          `position:absolute;left:${r.left - 5}px;top:${r.top - 5}px;width:${r.width + 10}px;height:${r.height + 10}px;border:3px solid #e53935;border-radius:8px;box-shadow:0 0 0 3px rgba(229,57,53,0.18)`,
        );
        root.appendChild(box);
        if (mark.label && j === 0) {
          const labTop = r.top - 30 < 4 ? r.bottom + 8 : r.top - 30;
          const label = document.createElement("div");
          label.textContent = mark.label;
          label.setAttribute(
            "style",
            `position:absolute;left:${Math.max(4, r.left)}px;top:${labTop}px;background:#e53935;color:#fff;font:700 13px/1.2 'Segoe UI',Arial,sans-serif;padding:5px 8px;border-radius:4px;white-space:nowrap`,
          );
          root.appendChild(label);
        }
        if (mark.arrow && j === 0) {
          const x1 = r.left + r.width / 2;
          const y1 = r.top + r.height / 2;
          const line = document.createElementNS(svgNS, "line");
          line.setAttribute("x1", String(x1));
          line.setAttribute("y1", String(y1));
          line.setAttribute("x2", String(x1 + (mark.arrow.dx || 90)));
          line.setAttribute("y2", String(y1 + (mark.arrow.dy || 40)));
          line.setAttribute("stroke", "#e53935");
          line.setAttribute("stroke-width", "4");
          line.setAttribute("marker-end", "url(#andon-arrow)");
          svg.appendChild(line);
        }
      });
    });
  }, marks);
}

async function shot(page, name, marks) {
  const file = path.join(OUT, name);
  if (fs.existsSync(file)) {
    console.log("exists", name);
    return;
  }
  if (marks && marks.length) await overlay(page, marks);
  await wait(180);
  await page.screenshot({ path: file, fullPage: false });
  console.log("saved", name);
  await page.evaluate(() =>
    document.getElementById("andon-guide-overlay")?.remove(),
  );
}

async function safe(name, fn) {
  try {
    await fn();
  } catch (e) {
    console.log("skip", name, String(e.message || e).split("\n")[0]);
  }
}

async function clickText(page, text) {
  return page.evaluate((text) => {
    const norm = (s) => (s || "").replace(/\s+/g, " ").trim();
    const els = Array.from(
      document.querySelectorAll(
        "button, .v-btn, .add-button, .init-group-shift-btn, .pp-button, .production-panel-header__nav-link, [role='button'], .v-list-item, a, .downtimes-panel__card",
      ),
    );
    const el = els.find((e) =>
      norm(e.innerText || e.textContent).includes(text),
    );
    if (!el) return false;
    el.click();
    return true;
  }, text);
}

async function login(page) {
  await page.goto(BASE + "/login", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("button.login-card__submit", { timeout: 20000 });
  const userSel = "input.login-card__field:not(.login-card__field--password)";
  const passSel =
    "input.login-card__field--password, input.login-card__field[type='password']";
  await page.click(userSel, { clickCount: 3 });
  await page.type(userSel, USER, { delay: 10 });
  await page.click(passSel, { clickCount: 3 });
  await page.type(passSel, PASS, { delay: 10 });
  await page.click("button.login-card__submit");
  await page.waitForFunction(
    () => !window.location.pathname.toLowerCase().includes("login"),
    { timeout: 40000 },
  );
  await wait(800);
}

async function layoutId(page) {
  await page.goto(BASE + "/LayoutsList/", { waitUntil: "networkidle2" });
  await page.waitForSelector(".layout-card", { timeout: 20000 });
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
    return walk(document.querySelector("#app") && document.querySelector("#app").__vue__);
  });
}

async function main() {
  if (!USER || !PASS) throw new Error("ANDON_USER / ANDON_PASS");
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
  const id = await layoutId(page);
  console.log("layoutId=", id);

  await safe("cp-extra", async () => {
    await page.goto(BASE + "/LayoutsList/ControlPoints/" + id, {
      waitUntil: "networkidle2",
    });
    await wait(900);
    const dt = await page.$('[title="Типы простоев"]');
    if (dt) await dt.click();
    await wait(700);
    const gear = await page.$('[title="Добавить настройку"]');
    if (gear) {
      await gear.click();
      await wait(700);
      await shot(page, "20-20-duty-setting-reminder.png", [
        { selector: ".v-input--checkbox, .v-label", label: "вызов дежурного" },
      ]);
      const addOpt = await page.evaluate(() => {
        const b = Array.from(document.querySelectorAll("button, .v-btn")).find(
          (e) => (e.innerText || "").trim() === "Добавить",
        );
        if (!b) return false;
        b.click();
        return true;
      });
      if (addOpt) {
        await wait(500);
        await shot(page, "14-16-downtime-add-option-dialog.png", [
          { selector: ".v-dialog--active", label: "Добавить настройку" },
        ]);
        await page.keyboard.press("Escape");
        await wait(300);
      }
      const box = await page.$(".v-input--checkbox");
      if (box) {
        await box.click();
        await wait(700);
        await shot(page, "14-15-downtime-duty-dialog.png", [
          { selector: ".v-dialog--active", label: "Дежурный" },
        ]);
      }
      await page.keyboard.press("Escape");
      await wait(300);
    }
    const melody = await page.$('[title="Прикрепить аудиофайл к типу простоя"]');
    if (melody) {
      await melody.click();
      await wait(600);
      await shot(page, "14-11-downtime-melody-dialog.png", [
        { selector: ".v-dialog--active", label: "Аудиофайл" },
      ]);
      await page.keyboard.press("Escape");
      await wait(300);
    }
    const resp = await page.$('[title="Ответственный"]');
    if (resp) {
      await resp.click();
      await wait(600);
      const plus = await page.$('[title="добавить ответственного"], [title="Добавить ответственного"]');
      await page.evaluate(() => {
        const t = Array.from(document.querySelectorAll("[title], button, .v-btn, i")).find(
          (e) => /ответственн/i.test((e.getAttribute("title") || "") + e.className),
        );
        if (t && t.getAttribute("title") && /добавить/i.test(t.getAttribute("title"))) t.click();
      });
      await wait(500);
      await shot(page, "14-4-add-responsible-dialog.png", [
        { selector: ".v-dialog--active", label: "Ответственный" },
      ]);
      await page.keyboard.press("Escape");
    }
    const def = await page.$('[title="Типы дефектов"]');
    if (def) {
      await def.click();
      await wait(600);
      if (await clickText(page, "Настроить отображение")) {
        await wait(500);
        await shot(page, "14-12-defects-display-settings.png", [
          { selector: ".card.mt-5.logo", label: "Отображение" },
        ]);
      }
      if (await clickText(page, "топ 16")) {
        await wait(500);
        await shot(page, "14-13-defects-top16.png", [
          { selector: ".card.mt-5.logo", label: "Топ 16" },
        ]);
      }
    }
    const delBtns = await page.$$(".card-row__groop-btns .v-btn");
    if (delBtns.length > 1) {
      await delBtns[1].click();
      await wait(500);
      await shot(page, "14-8-delete-point-dialog.png", [
        { selector: ".v-dialog--active, .base-dialog", label: "Удаление" },
      ]);
      await clickText(page, "Отменить");
      await page.keyboard.press("Escape");
    }
  });

  await safe("workplace-pp", async () => {
    await page.goto(BASE + "/LayoutsList/WorkPlaceList/" + id, {
      waitUntil: "networkidle2",
    });
    await wait(900);
    const tile = await page.$(".workplace-link");
    if (!tile) return;
    await tile.click();
    await wait(1800);
    await shot(page, "20-19-downtimes-section.png", [
      { selector: ".downtimes-panel, .downtimes-panel__card", label: "Простои" },
    ]);
    await shot(page, "20-22-defects-section.png", [
      { selector: ".defect-registration-panel, .production-panel", label: "Брак" },
    ]);
    await shot(page, "20-17-undo-last.png", [
      { selector: ".production-panel__cancel-last", label: "Отменить последнее" },
    ]);
    if (await clickText(page, "ИНФОРМАЦИЯ О НАРАБОТКЕ")) {
      await wait(500);
      await shot(page, "20-2-model-list-dialog.png", [
        { selector: ".v-dialog--active", label: "Список моделей" },
      ]);
      await page.keyboard.press("Escape");
    }
    const dtCard = await page.$(".downtimes-panel__card");
    if (dtCard) {
      await dtCard.click();
      await wait(800);
      await shot(page, "20-8-comment-dialog.png", [
        { selector: ".base-dialog, .v-dialog--active", label: "Комментарий" },
      ]);
      await shot(page, "20-7-repair-dialog.png", [
        { selector: ".base-dialog, .v-dialog--active", label: "Ремонт" },
      ]);
      await clickText(page, "ОТМЕНИТЬ");
      await page.keyboard.press("Escape");
      await wait(300);
    }
    if (await clickText(page, "МАССОВЫЙ ДЕФЕКТ")) {
      await wait(500);
      await shot(page, "20-12-mass-defect-dialog.png", [
        { selector: ".v-dialog--active, .mass-defect-dialog", label: "Массовый дефект" },
      ]);
      await clickText(page, "ОТМЕНА");
      await page.keyboard.press("Escape");
    }
    if (await clickText(page, "ПРОЧЕЕ")) {
      await wait(400);
      await shot(page, "20-11-defects-second-level.png", [
        { selector: ".defect-registration-panel", label: "Прочее" },
      ]);
    }
    const masterTip = await page.$(".work-batch-panel__sub");
    if (masterTip) {
      await masterTip.hover();
      await wait(400);
      await shot(page, "20-3-master-tooltip.png", [
        { selector: ".work-batch-panel__tooltip", label: "Мастер" },
      ]);
    }
    if (await clickText(page, "ПЕРЕЙТИ В ОТЧЁТ МАСТЕРА")) {
      await wait(1800);
      const week = await page.$(".table-row");
      if (week) {
        await week.click();
        await wait(1000);
        await shot(page, "23-4-report-table-expanded.png", [
          { selector: ".custom-table", label: "Неделя" },
        ]);
        const day = await page.$(".table-row ~ .table-row, .custom-table-body .table-row:nth-child(2)");
        const rows = await page.$$(".table-row");
        if (rows[1]) {
          await rows[1].click();
          await wait(1000);
          await shot(page, "23-8-report-table-shifts.png", [
            { selector: ".custom-table", label: "Смены" },
          ]);
        }
        await page.evaluate(() => {
          const rows = Array.from(document.querySelectorAll(".table-row, .col"));
          const shift = rows.find((r) => /^\s*\d+\s*$/.test((r.innerText || "").split("\n")[0]) === false);
          const clickable = Array.from(document.querySelectorAll(".custom-table-body .table-row"));
          if (clickable[2]) clickable[2].click();
        });
        await wait(1500);
        if ((page.url() || "").includes("ShiftInterface")) {
          await shot(page, "25-1-shift-interface-overview.png", []);
          await shot(page, "25-10-shift-table-product-row.png", [
            { selector: ".data-table, table", label: "Таблица моделей" },
          ]);
          if (await clickText(page, "Добавить модель")) {
            await wait(700);
            await shot(page, "25-2-add-model-dialog.png", [
              { selector: ".v-dialog--active, .base-dialog", label: "Новая модель" },
            ]);
            await page.keyboard.press("Escape");
          }
          if (await clickText(page, "Показать операторов")) {
            await wait(500);
            await shot(page, "25-9-shift-operators-dialog.png", [
              { selector: ".v-dialog--active, .base-dialog", label: "Операторы" },
            ]);
            await page.keyboard.press("Escape");
          }
        }
      }
      await page.evaluate(() => {
        const btn = Array.from(document.querySelectorAll("button, .v-btn, i")).find(
          (e) => /mdi-pencil|редактировать/i.test(e.className + e.innerText),
        );
        if (btn) btn.click();
      });
      await wait(400);
      await shot(page, "23-5-edit-shift-dialog.png", [
        { selector: ".v-dialog--active", label: "Редактирование смены" },
      ]);
      await page.keyboard.press("Escape");
    }
  });

  await safe("reports", async () => {
    await page.goto(BASE + "/Report", { waitUntil: "networkidle2" });
    await wait(800);
    const tile = await page.$(".v-card");
    if (tile) await tile.click();
    await wait(2000);
    await shot(page, "40-1-report-downtimes-overview.png", []);
    if (await clickText(page, "Подробнее")) {
      await wait(600);
      await shot(page, "40-3-problem-table.png", [
        { selector: "table, .v-data-table", label: "Случаи простоя" },
      ]);
    }
    if (await clickText(page, "корзина")) {
      await wait(500);
      await shot(page, "40-4-history-dialog.png", [
        { selector: ".v-dialog--active", label: "История изменений" },
      ]);
      await page.keyboard.press("Escape");
    }
    await page.goto(BASE + "/ProgressReport", { waitUntil: "networkidle2" });
    await wait(800);
    const ptile = await page.$(".v-card");
    if (ptile) await ptile.click();
    await wait(2000);
    await shot(page, "41-2-progress-report-filled.png", []);
  });

  await safe("admin-more", async () => {
    await page.goto(BASE + "/NewUser", { waitUntil: "networkidle2" });
    await wait(600);
    const lock = await page.$(".mdi-lock, .mdi-key, [title*='парол']");
    await page.evaluate(() => {
      const icons = Array.from(document.querySelectorAll("i, button, .v-icon"));
      const el = icons.find((e) => /lock|ключ|парол/i.test(e.className + (e.getAttribute("title") || "")));
      if (el) el.click();
    });
    await wait(400);
    await shot(page, "50-3-change-password-dialog.png", [
      { selector: ".v-dialog--active", label: "Смена пароля" },
    ]);
    await page.keyboard.press("Escape");
    await page.evaluate(() => {
      const icons = Array.from(document.querySelectorAll("i, button"));
      const el = icons.find((e) => /delete|корзин/i.test(e.className));
      if (el) el.click();
    });
    await wait(400);
    await shot(page, "50-5-delete-user-dialog.png", [
      { selector: ".v-dialog--active", label: "Удаление" },
    ]);
    await page.keyboard.press("Escape");
  });

  await safe("group-create", async () => {
    await page.goto(BASE + "/LayoutsGroup/", { waitUntil: "networkidle2" });
    await wait(800);
    const add = await page.$(".add-button");
    if (add) {
      await add.click();
      await wait(500);
      await shot(page, "16-2-create-group-dialog.png", [
        { selector: ".v-dialog--active", label: "Создание группы" },
      ]);
      await page.keyboard.press("Escape");
    }
  });

  await safe("group-more", async () => {
    const gid = await page.evaluate(() => {
      const walk = (vm) => {
        if (!vm) return null;
        const list = vm.parent_layouts || (vm.$data && vm.$data.parent_layouts);
        if (Array.isArray(list) && list[0] && list[0].id != null) return String(list[0].id);
        for (const kid of vm.$children || []) {
          const found = walk(kid);
          if (found) return found;
        }
        return null;
      };
      const root = document.querySelector("#app");
      return walk(root && root.__vue__);
    });
    await page.goto(BASE + "/LayoutsGroup/", { waitUntil: "networkidle2" });
    await wait(800);
    const groupId = await page.evaluate(() => {
      const walk = (vm) => {
        if (!vm) return null;
        const list = vm.parent_layouts || (vm.$data && vm.$data.parent_layouts);
        if (Array.isArray(list) && list[0] && list[0].id != null) return String(list[0].id);
        for (const kid of vm.$children || []) {
          const found = walk(kid);
          if (found) return found;
        }
        return null;
      };
      return walk(document.querySelector("#app") && document.querySelector("#app").__vue__);
    });
    if (!groupId) return;
    await page.goto(BASE + "/LayoutsGroup/SettingUpInformation/" + groupId, {
      waitUntil: "networkidle2",
    });
    await wait(900);
    if (await clickText(page, "Добавить контрольную точку")) {
      await wait(700);
      await shot(page, "17-2-add-control-point-scheme.png", [
        { selector: ".v-dialog--active, .base-dialog", label: "Задание точки" },
      ]);
      await page.keyboard.press("Escape");
    }
    await page.goto(BASE + "/LayoutsGroup/LayoutsGroupToList/" + groupId, {
      waitUntil: "networkidle2",
    });
    await wait(800);
    if (await clickText(page, "Добавить лейаут")) {
      await wait(500);
      await shot(page, "19-2-add-layout-to-group.png", [
        { selector: ".v-dialog--active", label: "Добавить табло" },
      ]);
      await page.keyboard.press("Escape");
    }
    const edit = await page.$(".layout-card__edit-icon");
    if (edit) {
      await edit.click();
      await wait(500);
      await shot(page, "19-3-edit-layout-in-group.png", [
        { selector: ".v-dialog--active", label: "Редактирование" },
      ]);
      await page.keyboard.press("Escape");
    }
  });

  await safe("revision", async () => {
    await page.goto(BASE + "/LayoutsList/WorkPlaceList/" + id, {
      waitUntil: "networkidle2",
    });
    await wait(800);
    const btns = await page.$$(".init-group-shift-btn");
    if (btns[1]) {
      await btns[1].click();
      await wait(1500);
      await shot(page, "24-1-revision-np.png", []);
      if (await clickText(page, "Показать фильтры")) {
        await wait(400);
        await shot(page, "24-2-filters-panel.png", []);
      }
      if (await clickText(page, "Добавление в ручной журнал")) {
        await wait(500);
        await shot(page, "24-3-add-journal-dialog.png", [
          { selector: ".v-dialog--active, .base-dialog", label: "Ручной журнал" },
        ]);
        await page.keyboard.press("Escape");
      }
    }
  });

  await safe("packing-search", async () => {
    await page.goto(BASE + "/PackingInstructions/", { waitUntil: "networkidle2" });
    await wait(500);
    const inp = await page.$(".v-autocomplete input, input[type='text']");
    if (inp) {
      await inp.click();
      await inp.type("упа", { delay: 40 });
      await wait(800);
      await shot(page, "31-3-packing-search-suggestions.png", [
        { selector: ".v-menu__content, .v-autocomplete__content", label: "Подсказки" },
      ]);
    }
    await page.goto(BASE + "/TechnicalDrawingsBk/", { waitUntil: "networkidle2" });
    await wait(500);
    const inp2 = await page.$(".v-autocomplete input, input[type='text']");
    if (inp2) {
      await inp2.click();
      await inp2.type("чер", { delay: 40 });
      await wait(800);
      await shot(page, "32-3-input-control-search.png", [
        { selector: ".v-menu__content, .v-autocomplete__content", label: "Подсказки" },
      ]);
    }
  });

  await browser.close();
  console.log("done");
}

main().catch((err) => {
  console.error("FATAL", err);
  process.exit(1);
});
