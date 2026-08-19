/**
 * Пересъёмка путающего кадра «Настройки» на карточке КТ + дежурный, мелодия, смена.
 * 14-7 и 14-17 перезаписываются специально.
 */
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer-core");

const BASE = process.env.ANDON_URL || "http://localhost:8080";
const USER = process.env.ANDON_USER;
const PASS = process.env.ANDON_PASS;
const OUT = path.join(__dirname, "md", "screenshots");
const FORCE = new Set([
  "14-7-shift-hours-panel.png",
  "14-17-edit-structure-dialog.png",
]);

const CHROME = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => fs.existsSync(p));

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
    document.body.appendChild(root);
    (marks || []).forEach((mark) => {
      const el = document.querySelector(mark.selector);
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width < 2) return;
      const box = document.createElement("div");
      box.setAttribute(
        "style",
        `position:absolute;left:${r.left - 5}px;top:${r.top - 5}px;width:${r.width + 10}px;height:${r.height + 10}px;border:3px solid #e53935;border-radius:8px`,
      );
      root.appendChild(box);
      if (mark.label) {
        const t = r.top - 30 < 8 ? r.bottom + 8 : r.top - 30;
        const lab = document.createElement("div");
        lab.textContent = mark.label;
        lab.setAttribute(
          "style",
          `position:absolute;left:${Math.max(8, r.left)}px;top:${t}px;background:#e53935;color:#fff;font:700 13px/1.2 'Segoe UI',Arial;padding:5px 8px;border-radius:4px;white-space:nowrap`,
        );
        root.appendChild(lab);
      }
    });
  }, marks);
}

async function hideDevOverlay(page) {
  await page.evaluate(() => {
    document
      .querySelectorAll("iframe#webpack-dev-server-client-overlay")
      .forEach((n) => n.remove());
    const el = document.getElementById("webpack-dev-server-client-overlay");
    if (el) el.remove();
  });
}

async function shot(page, name, marks) {
  const file = path.join(OUT, name);
  if (!FORCE.has(name) && fs.existsSync(file)) {
    console.log("exists", name);
    return;
  }
  await hideDevOverlay(page);
  await page.mouse.click(500, 220).catch(() => {});
  await wait(200);
  if (marks && marks.length) await overlay(page, marks);
  await wait(150);
  await page.screenshot({ path: file, fullPage: false });
  console.log("saved", name);
  await page.evaluate(() =>
    document.getElementById("andon-guide-overlay")?.remove(),
  );
}

async function clickText(page, text) {
  return page.evaluate((text) => {
    const n = (s) => (s || "").replace(/\s+/g, " ").trim();
    const el = Array.from(
      document.querySelectorAll(
        "button, .v-btn, .pp-button, .production-panel-header__nav-link, .production-output-action-btn, .table-row",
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
  const p = "input.login-card__field--password, input[type=password]";
  await page.click(u, { clickCount: 3 });
  await page.type(u, USER, { delay: 8 });
  await page.click(p, { clickCount: 3 });
  await page.type(p, PASS, { delay: 8 });
  await page.click("button.login-card__submit");
  await page.waitForFunction(
    () => !location.pathname.toLowerCase().includes("login"),
    { timeout: 40000 },
  );
  await wait(1000);
}

async function main() {
  if (!USER || !PASS) throw new Error("ANDON_USER / ANDON_PASS");
  const browser = await puppeteer.launch({
    headless: true,
    executablePath: CHROME,
    defaultViewport: { width: 1440, height: 900 },
    args: ["--lang=ru-RU"],
  });
  const page = await browser.newPage();
  page.setDefaultTimeout(40000);
  await login(page);

  await page.goto(BASE + "/LayoutsList/", { waitUntil: "networkidle2" });
  await wait(2500);
  let layoutId = await page.evaluate(() => {
    const walk = (vm) => {
      if (!vm) return null;
      if (Array.isArray(vm.layouts_list) && vm.layouts_list[0])
        return String(vm.layouts_list[0].id);
      for (const c of vm.$children || []) {
        const f = walk(c);
        if (f) return f;
      }
      return null;
    };
    const app = document.querySelector("#app");
    return walk(app && app.__vue__);
  });
  if (!layoutId) layoutId = "11";
  console.log("layoutId", layoutId, "url", page.url());

  console.log("=== контрольные точки: путающий кадр Настройки ===");
  await page.goto(BASE + "/LayoutsList/ControlPoints/" + layoutId, {
    waitUntil: "networkidle2",
  });
  await wait(1200);
  await page.mouse.click(400, 180);
  await wait(300);

  const clock = await page.$('[title="Время смены"]');
  if (clock) {
    await clock.click();
    await wait(700);
    await shot(page, "14-7-shift-hours-panel.png", [
      { selector: ".v-text-field, .v-alert", label: "Время смены" },
    ]);
  }

  const settingsBtn = await page.$(".card-row__groop-btns .v-btn");
  if (settingsBtn) {
    await settingsBtn.click();
    await wait(1000);
    await shot(page, "14-17-edit-structure-dialog.png", [
      { selector: ".v-dialog--active", label: "Редактирование структуры" },
    ]);
    await page.keyboard.press("Escape");
    await wait(400);
  }

  console.log("=== дежурный и мелодия ===");
  await page.click('[title="Типы простоев"]');
  await wait(2000);
  const gear = await page.$('[title="Добавить настройку"]');
  if (gear) {
    await gear.click();
    await wait(900);
    await shot(page, "20-20-duty-setting-reminder.png", [
      { selector: ".v-input--checkbox", label: "вызов дежурного" },
    ]);
    await page.evaluate(() => {
      const b = Array.from(document.querySelectorAll(".v-btn")).find(
        (e) => (e.innerText || "").trim() === "Добавить",
      );
      if (b) b.click();
    });
    await wait(500);
    await shot(page, "14-16-downtime-add-option-dialog.png", [
      { selector: ".v-dialog--active", label: "Добавить настройку" },
    ]);
    await page.keyboard.press("Escape");
    await wait(400);
    await page.click(".v-input--checkbox");
    await wait(800);
    await shot(page, "14-15-downtime-duty-dialog.png", [
      { selector: ".v-dialog--active", label: "Дежурный" },
    ]);
    await page.keyboard.press("Escape");
    await wait(300);
    await page.keyboard.press("Escape");
    await wait(300);
  } else {
    console.log("no gear icon");
  }
  const melody = await page.$('[title="Прикрепить аудиофайл к типу простоя"]');
  if (melody) {
    await melody.click();
    await wait(700);
    await shot(page, "14-11-downtime-melody-dialog.png", [
      { selector: ".v-dialog--active", label: "Аудиофайл" },
    ]);
    await page.keyboard.press("Escape");
  } else {
    console.log("no melody icon");
  }

  console.log("=== смена ===");
  await page.goto(BASE + "/LayoutsList/WorkPlaceList/" + layoutId, {
    waitUntil: "networkidle2",
  });
  await wait(1000);
  const tile = await page.$(".workplace-link");
  if (tile) {
    await tile.click();
    await wait(1800);
    await clickText(page, "ПЕРЕЙТИ В ОТЧЁТ МАСТЕРА");
    await wait(2000);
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
      if (rows[2]) {
        await rows[2].click();
        await wait(2000);
      }
    }
    if ((page.url() || "").includes("ShiftInterface")) {
      await shot(page, "25-1-shift-interface-overview.png", []);
      await shot(page, "25-10-shift-table-product-row.png", [
        { selector: "table, .data-table", label: "Модели" },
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
    }
  }

  await browser.close();
  console.log("done");
}

main().catch((e) => {
  console.error("FATAL", e);
  process.exit(1);
});
