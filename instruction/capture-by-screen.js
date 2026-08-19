/**
 * Съёмка по экранам: 1) контрольные точки  2) наработка  3) смена.
 * Уже существующие PNG не перезаписываются.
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
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
].filter(Boolean);

function findBrowser() {
  return CHROME_CANDIDATES.find((p) => fs.existsSync(p));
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
    svg.setAttribute("style", "position:absolute;left:0;top:0;width:100%;height:100%");
    svg.innerHTML =
      '<defs><marker id="a-arr" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="#e53935"/></marker></defs>';
    root.appendChild(svg);
    document.body.appendChild(root);
    (marks || []).forEach((mark) => {
      const els = mark.all
        ? Array.from(document.querySelectorAll(mark.selector))
        : [document.querySelector(mark.selector)].filter(Boolean);
      els.forEach((el, j) => {
        const r = el.getBoundingClientRect();
        if (r.width < 2) return;
        const box = document.createElement("div");
        box.setAttribute(
          "style",
          `position:absolute;left:${r.left - 5}px;top:${r.top - 5}px;width:${r.width + 10}px;height:${r.height + 10}px;border:3px solid #e53935;border-radius:8px`,
        );
        root.appendChild(box);
        if (mark.label && j === 0) {
          const t = r.top - 30 < 4 ? r.bottom + 8 : r.top - 30;
          const lab = document.createElement("div");
          lab.textContent = mark.label;
          lab.setAttribute(
            "style",
            `position:absolute;left:${Math.max(4, r.left)}px;top:${t}px;background:#e53935;color:#fff;font:700 13px/1.2 'Segoe UI',Arial;padding:5px 8px;border-radius:4px;white-space:nowrap`,
          );
          root.appendChild(lab);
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
  await wait(150);
  await page.screenshot({ path: file, fullPage: false });
  console.log("saved", name);
  await page.evaluate(() => document.getElementById("andon-guide-overlay")?.remove());
}

async function clickText(page, text) {
  return page.evaluate((text) => {
    const n = (s) => (s || "").replace(/\s+/g, " ").trim();
    const el = Array.from(
      document.querySelectorAll(
        "button, .v-btn, .add-button, .pp-button, .production-panel-header__nav-link, .production-output-action-btn, .init-group-shift-btn, [role=button]",
      ),
    ).find((e) => n(e.innerText).includes(text));
    if (!el) return false;
    el.click();
    return true;
  }, text);
}

async function login(page) {
  await page.goto(BASE + "/login", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("button.login-card__submit", { timeout: 20000 });
  const u = "input.login-card__field:not(.login-card__field--password)";
  const p = "input.login-card__field--password, input[type='password']";
  await page.click(u, { clickCount: 3 });
  await page.type(u, USER, { delay: 8 });
  await page.click(p, { clickCount: 3 });
  await page.type(p, PASS, { delay: 8 });
  await page.click("button.login-card__submit");
  await page.waitForFunction(
    () => !location.pathname.toLowerCase().includes("login"),
    { timeout: 40000 },
  );
  await wait(800);
  console.log("afterLogin", page.url());
}

async function getLayoutId(page) {
  await page.goto(BASE + "/LayoutsList/", { waitUntil: "networkidle2" });
  await wait(1500);
  await page.waitForSelector(".layout-card", { timeout: 40000 });
  return page.evaluate(() => {
    const walk = (vm) => {
      if (!vm) return null;
      const list = vm.layouts_list;
      if (Array.isArray(list) && list[0]) return String(list[0].id);
      for (const c of vm.$children || []) {
        const f = walk(c);
        if (f) return f;
      }
      return null;
    };
    const app = document.querySelector("#app");
    return walk(app && app.__vue__);
  });
}

async function block(title, fn) {
  console.log("\n===", title, "===");
  try {
    await fn();
  } catch (e) {
    console.log("block-fail", title, String(e.message || e).split("\n")[0]);
  }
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
  const layoutId = await getLayoutId(page);
  console.log("layoutId", layoutId);

  await block("контрольные точки", async () => {
    await page.goto(BASE + "/LayoutsList/ControlPoints/" + layoutId, {
      waitUntil: "networkidle2",
    });
    await wait(1000);
    await page.click('[title="Типы простоев"]');
    await wait(800);
    const gear = await page.$('[title="Добавить настройку"]');
    if (gear) {
      await gear.click();
      await wait(800);
      await shot(page, "20-20-duty-setting-reminder.png", [
        { selector: ".v-input--checkbox", label: "вызов дежурного" },
      ]);
      const add = await page.evaluate(() => {
        const b = Array.from(document.querySelectorAll(".v-btn, button")).find(
          (e) => (e.innerText || "").trim() === "Добавить",
        );
        if (!b) return false;
        b.click();
        return true;
      });
      if (add) {
        await wait(500);
        await shot(page, "14-16-downtime-add-option-dialog.png", [
          { selector: ".v-dialog--active", label: "Добавить настройку" },
        ]);
        await page.keyboard.press("Escape");
        await wait(400);
      }
      await page.click(".v-input--checkbox");
      await wait(800);
      await shot(page, "14-15-downtime-duty-dialog.png", [
        { selector: ".v-dialog--active", label: "Дежурный" },
      ]);
      await page.keyboard.press("Escape");
      await wait(300);
      await page.keyboard.press("Escape");
      await wait(300);
    }
    const melody = await page.$('[title="Прикрепить аудиофайл к типу простоя"]');
    if (melody) {
      await melody.click();
      await wait(700);
      await shot(page, "14-11-downtime-melody-dialog.png", [
        { selector: ".v-dialog--active", label: "Аудиофайл" },
      ]);
      await page.keyboard.press("Escape");
      await wait(300);
    }
    await page.click('[title="Ответственный"]');
    await wait(600);
    await page.evaluate(() => {
      const img = document.querySelector('[title*="ответственн" i], [title*="Ответственн"]');
      if (img) img.click();
    });
    await wait(500);
    await shot(page, "14-4-add-responsible-dialog.png", [
      { selector: ".v-dialog--active", label: "Ответственный" },
    ]);
    await page.keyboard.press("Escape");
    await wait(300);

    await page.click('[title="Типы дефектов"]');
    await wait(700);
    await clickText(page, "Настроить отображение");
    await wait(500);
    await shot(page, "14-12-defects-display-settings.png", [
      { selector: ".card.mt-5.logo", label: "Отображение" },
    ]);
    await clickText(page, "топ 16");
    await wait(500);
    await shot(page, "14-13-defects-top16.png", [
      { selector: ".card.mt-5.logo", label: "Топ 16" },
    ]);
    await clickText(page, "Добавить дефект");
    await wait(500);
    await shot(page, "14-14-add-defect-dialog.png", [
      { selector: ".v-dialog--active", label: "Новый дефект" },
    ]);
    await page.keyboard.press("Escape");
    await wait(300);

    const dels = await page.$$(".card-row__groop-btns .v-btn");
    if (dels[1]) {
      await dels[1].click();
      await wait(500);
      await shot(page, "14-8-delete-point-dialog.png", [
        { selector: ".v-dialog--active, .base-dialog", label: "Удаление" },
      ]);
      await clickText(page, "Отменить");
      await page.keyboard.press("Escape");
    }
  });

  await block("наработка", async () => {
    await page.goto(BASE + "/LayoutsList/WorkPlaceList/" + layoutId, {
      waitUntil: "networkidle2",
    });
    await wait(900);
    const tile = await page.$(".workplace-link");
    if (!tile) return;
    await tile.click();
    await wait(1800);
    await clickText(page, "НАРАБОТКА");
    await wait(800);
    await shot(page, "20-13-start-model.png", [
      { selector: ".production-output-action-btn--green", label: "Начать" },
    ]);
    await shot(page, "20-15-resume-model.png", [
      { selector: ".production-output-action-btn--outline", label: "Возобновить" },
    ]);
    const startBtns = await page.$$(".production-output-action-btn--green");
    if (startBtns[0]) {
      await startBtns[0].click();
      await wait(1000);
      if (startBtns[1]) {
        await startBtns[1].click();
        await wait(800);
      }
      await shot(page, "20-14-model-paused.png", [
        { selector: ".production-output-dialog, .v-dialog--active, .base-dialog", label: "Пауза" },
      ]);
    }
    const enter = await page.evaluate(() => {
      const b = Array.from(document.querySelectorAll("button")).find((e) =>
        (e.innerText || "").includes("Ввести"),
      );
      if (!b) return false;
      b.click();
      return true;
    });
    if (enter) {
      await wait(400);
      await shot(page, "20-5-quantity-input.png", [
        { selector: "input, .production-output-dialog", label: "Количество" },
      ]);
      await clickText(page, "Отмена");
    }
    await page.keyboard.press("Escape");
    await wait(400);

    const cards = await page.$$(".downtimes-panel__card");
    for (const card of cards) {
      const clickable = await card.evaluate(
        (el) => !el.querySelector(".downtimes-panel__card-chip"),
      );
      if (!clickable) continue;
      await card.click();
      await wait(800);
      await shot(page, "20-8-comment-dialog.png", [
        { selector: ".base-dialog", label: "Комментарий" },
      ]);
      await shot(page, "20-7-repair-dialog.png", [
        { selector: ".base-dialog", label: "Ремонт" },
      ]);
      await clickText(page, "ОТМЕНИТЬ");
      await page.keyboard.press("Escape");
      break;
    }
    if (await clickText(page, "ПРОЧЕЕ")) {
      await wait(400);
      await shot(page, "20-11-defects-second-level.png", [
        { selector: ".defect-registration-panel", label: "Прочее" },
      ]);
    }
    const sub = await page.$(".work-batch-panel__sub");
    if (sub) {
      await sub.hover();
      await wait(400);
      await shot(page, "20-3-master-tooltip.png", [
        { selector: ".work-batch-panel__tooltip", label: "Мастер" },
      ]);
    }
  });

  await block("смена", async () => {
    if (await clickText(page, "ПЕРЕЙТИ В ОТЧЁТ МАСТЕРА")) {
      await wait(2000);
    } else {
      return;
    }
    const week = await page.$(".table-row");
    if (week) {
      await week.click();
      await wait(1200);
      await shot(page, "23-4-report-table-expanded.png", [
        { selector: ".custom-table", label: "Неделя" },
      ]);
      const rows = await page.$$(".table-row");
      if (rows[1]) {
        await rows[1].click();
        await wait(1200);
        await shot(page, "23-8-report-table-shifts.png", [
          { selector: ".custom-table", label: "Смены" },
        ]);
      }
      await page.evaluate(() => {
        const rows = Array.from(document.querySelectorAll(".table-row"));
        if (rows[2]) rows[2].click();
      });
      await wait(1800);
    }
    if ((page.url() || "").includes("ShiftInterface")) {
      await shot(page, "25-1-shift-interface-overview.png", []);
      await shot(page, "25-10-shift-table-product-row.png", [
        { selector: ".data-table, table", label: "Модели" },
      ]);
      await shot(page, "25-11-shift-kpi-rows.png", [
        { selector: ".data-table, table", label: "Показатели" },
      ]);
      await clickText(page, "Добавить модель");
      await wait(700);
      await shot(page, "25-2-add-model-dialog.png", [
        { selector: ".v-dialog--active, .base-dialog", label: "Новая модель" },
      ]);
      await page.keyboard.press("Escape");
      await wait(300);
      await clickText(page, "Показать операторов");
      await wait(500);
      await shot(page, "25-9-shift-operators-dialog.png", [
        { selector: ".v-dialog--active, .base-dialog", label: "Операторы" },
      ]);
      await page.keyboard.press("Escape");
    }
  });

  await browser.close();
  console.log("\ndone");
}

main().catch((err) => {
  console.error("FATAL", err);
  process.exit(1);
});
