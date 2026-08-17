/**
 * Съёмка отчёта мастера (area 125) и интерфейса смены.
 * Ждёт исчезновения прелоадеров. Не закрывает смену.
 *
 *   ANDON_USER=… ANDON_PASS=… node instruction/capture-master-shift-125.js
 */
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer-core");

const BASE = process.env.ANDON_URL || "http://localhost:8080";
const USER = process.env.ANDON_USER;
const PASS = process.env.ANDON_PASS;
const AREA = process.env.ANDON_AREA_ID || "125";
const MASTER =
  BASE +
  `/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/${AREA}`;
const OUT = path.join(__dirname, "md", "screenshots");
const CHROME = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => fs.existsSync(p));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function hideDev(page) {
  await page.evaluate(() => {
    document
      .querySelectorAll("iframe#webpack-dev-server-client-overlay")
      .forEach((n) => n.remove());
  });
}

async function waitNoLoading(page, timeout = 90000) {
  await hideDev(page);
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const ok = await page.evaluate(() => {
      const t = document.body.innerText || "";
      if (location.pathname.toLowerCase().includes("login")) return false;
      if (t.includes("Загрузка данных. Ожидайте")) return false;
      if (t.includes("Загрузка данных...")) return false;
      if (t.includes("Загрузка данных…")) return false;
      const skel = document.querySelector(".v-skeleton-loader, .custom-skeleton");
      if (skel && skel.offsetParent !== null) return false;
      return (
        t.includes("ОТЧЁТ МАСТЕРА") ||
        t.includes("ОТЧЕТ МАСТЕРА") ||
        t.includes("№ НЕДЕЛИ") ||
        t.includes("Добавить модель") ||
        t.includes("Смена")
      );
    });
    if (ok) {
      await wait(1500);
      return true;
    }
    await wait(500);
  }
  console.log("waitNoLoading timeout");
  await wait(1500);
  return false;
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
    document.body.appendChild(root);
    (marks || []).forEach((mark) => {
      let el = null;
      if (mark.text) {
        const dialogs = [
          ...document.querySelectorAll(".v-dialog--active, .base-dialog"),
        ];
        el =
          [...dialogs]
            .reverse()
            .find((d) => (d.innerText || "").includes(mark.text)) ||
          dialogs[dialogs.length - 1];
      } else {
        el = document.querySelector(mark.selector);
      }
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
        const t = r.top - 28 < 8 ? r.bottom + 6 : r.top - 28;
        const lab = document.createElement("div");
        lab.textContent = mark.label;
        lab.setAttribute(
          "style",
          `position:absolute;left:${Math.max(8, r.left)}px;top:${t}px;background:#e53935;color:#fff;font:700 13px/1.2 'Segoe UI',Arial;padding:4px 8px;border-radius:4px;white-space:nowrap`,
        );
        root.appendChild(lab);
      }
    });
  }, marks);
}

async function clearOverlay(page) {
  await page.evaluate(() =>
    document.getElementById("andon-guide-overlay")?.remove(),
  );
}

async function shot(page, name, marks) {
  await hideDev(page);
  await wait(400);
  if (marks && marks.length) await overlay(page, marks);
  await wait(200);
  await page.screenshot({ path: path.join(OUT, name), fullPage: false });
  console.log("saved", name);
  await clearOverlay(page);
}

async function clickText(page, text) {
  const ok = await page.evaluate((t) => {
    const needle = t.replace(/\s+/g, " ").toLowerCase();
    const el = Array.from(
      document.querySelectorAll(".v-btn, button, .pp-button, a, .add-button"),
    ).find((e) =>
      (e.innerText || "").replace(/\s+/g, " ").toLowerCase().includes(needle),
    );
    if (!el || el.disabled) return false;
    el.click();
    return true;
  }, text);
  console.log("clickText", text, ok);
  return ok;
}

async function esc(page, n = 1) {
  for (let i = 0; i < n; i++) {
    await page.keyboard.press("Escape");
    await wait(350);
  }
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
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({
    headless: true,
    executablePath: CHROME,
    defaultViewport: { width: 1440, height: 900 },
    args: ["--lang=ru-RU"],
  });
  const page = await browser.newPage();
  page.setDefaultTimeout(45000);
  await login(page);

  await page.goto(MASTER, { waitUntil: "domcontentloaded" });
  await waitNoLoading(page);
  console.log("master url", page.url());

  // 23-1 overview
  await shot(page, "23-1-master-report.png", [
    { selector: ".custom-table, .v-card", label: "Отчёт мастера" },
  ]);

  // открыть смену / показать открытые
  if (await clickText(page, "показать открытые смены")) {
    await wait(1200);
    await shot(page, "23-3-open-shift-window.png", [
      { text: "открыт", label: "Открытые смены" },
    ]);
    await esc(page, 2);
    await wait(400);
  } else if (await clickText(page, "открыть смену")) {
    await wait(1200);
    await shot(page, "23-2-open-shift-dialog.png", [
      { text: "Открытие новой смены", label: "Открытие смены" },
    ]);
    await clickText(page, "ОТМЕНА");
    await esc(page, 2);
    await wait(400);
  }

  // раскрыть неделю
  const weekClicked = await page.evaluate(() => {
    const rows = [...document.querySelectorAll(".custom-table-body > .table-row, .custom-table-body .table-row")];
    // first week-level row is usually the direct child
    const week = document.querySelector(".custom-table-body > div > .table-row, .custom-table-body .d-flex.table-row");
    const target =
      [...document.querySelectorAll(".custom-table-body .table-row")].find(
        (r) => {
          const cols = r.querySelectorAll(".col");
          // week row often has week number in second col and no deep nesting markers
          return cols.length > 5 && r.querySelector("img");
        },
      ) || week;
    if (!target) return false;
    target.click();
    return true;
  });
  console.log("week expand", weekClicked);
  await wait(2500);
  await waitNoLoading(page);
  await shot(page, "23-4-report-table-expanded.png", [
    { selector: ".custom-table", label: "Неделя" },
  ]);

  // раскрыть день (вторая строка после недели)
  const dayClicked = await page.evaluate(() => {
    const rows = [...document.querySelectorAll(".custom-table-body .table-row")];
    // skip first (week), click second if looks like day (date-ish)
    if (rows.length < 2) return false;
    rows[1].click();
    return true;
  });
  console.log("day expand", dayClicked);
  await wait(2500);
  await waitNoLoading(page);
  await shot(page, "23-8-report-table-shifts.png", [
    { selector: ".custom-table", label: "Смены" },
  ]);

  // расшифровка брака/простоев — клик по ячейке с данными
  const detail = await page.evaluate(() => {
    const cells = [
      ...document.querySelectorAll(".custom-table-body .table-row .col"),
    ];
    const cell = cells.find((c) => {
      const t = (c.innerText || "").trim();
      return /^\d/.test(t) && t !== "0" && t !== "0 / 0" && t.includes("/");
    });
    // prefer scrap/downtime clickable cols — any col with stop handler that has non-zero
    const nonzero = cells.find((c) => {
      const t = (c.innerText || "").trim();
      return t && t !== "-" && t !== "0" && t !== "0 / 0" && /\d/.test(t);
    });
    const target = nonzero || cell;
    if (!target) return false;
    target.click();
    return target.innerText.slice(0, 20);
  });
  console.log("detail click", detail);
  await wait(1200);
  const hasDetail = await page.evaluate(() => {
    const d = document.querySelector(".v-dialog--active, .base-dialog");
    return d && /брак|прост|расшифр|детал|истор/i.test(d.innerText || "");
  });
  if (hasDetail) {
    await shot(page, "23-6-scrap-nrft-detail-dialog.png", [
      { selector: ".v-dialog--active, .base-dialog", label: "Расшифровка" },
    ]);
    await esc(page, 2);
  } else {
    console.log("skip 23-6 — нет окна расшифровки");
    await esc(page, 1);
  }

  // карандаш редактирования смены / удаление — на строке смены
  const editClicked = await page.evaluate(() => {
    const icons = [
      ...document.querySelectorAll(
        ".mdi-pencil, .mdi-pencil-outline, [class*='pencil'], img[src*='edit'], img[src*='pencil']",
      ),
    ];
    const btn = icons[0]?.closest("button, .v-btn, .col, div") || icons[0];
    if (!btn) {
      // try by title
      const t = document.querySelector('[title*="едакт"], [title*="Edit"]');
      if (t) {
        t.click();
        return "title";
      }
      return false;
    }
    btn.click();
    return true;
  });
  console.log("edit shift", editClicked);
  if (editClicked) {
    await wait(1200);
    const editDlg = await page.evaluate(() => {
      const d = document.querySelector(".v-dialog--active, .base-dialog");
      return d && /редакт|смен/i.test(d.innerText || "");
    });
    if (editDlg) {
      await shot(page, "23-5-edit-shift-dialog.png", [
        { selector: ".v-dialog--active, .base-dialog", label: "Редактирование" },
      ]);
      await clickText(page, "ОТМЕНА");
      await esc(page, 2);
    }
  }

  const delClicked = await page.evaluate(() => {
    const icons = [
      ...document.querySelectorAll(
        ".mdi-delete, .mdi-trash-can, [class*='delete'], img[src*='delete'], img[src*='trash']",
      ),
    ];
    const btn = icons[0]?.closest("button, .v-btn, .col, div") || icons[0];
    if (!btn) return false;
    btn.click();
    return true;
  });
  console.log("delete shift icon", delClicked);
  if (delClicked) {
    await wait(1000);
    const confirm = await page.evaluate(() => {
      const d = document.querySelector(".v-dialog--active, .base-dialog");
      return d && /удал|подтверд/i.test(d.innerText || "");
    });
    if (confirm) {
      await shot(page, "23-7-delete-shift-dialog.png", [
        { selector: ".v-dialog--active, .base-dialog", label: "Удаление" },
      ]);
      await clickText(page, "Отменить");
      await clickText(page, "ОТМЕНА");
      await clickText(page, "Нет");
      await esc(page, 2);
    }
  }

  // переход в интерфейс смены — клик по строке смены (не стрелка)
  const toShift = await page.evaluate(() => {
    const rows = [...document.querySelectorAll(".custom-table-body .table-row")];
    // last rows are usually shifts after expand; pick active-row or last with enough cols
    const shiftRow =
      rows.find((r) => r.classList.contains("active-row")) ||
      [...rows].reverse().find((r) => r.querySelectorAll(".col").length > 8);
    if (!shiftRow) return false;
    // click middle of row (not first col with arrow)
    const cols = shiftRow.querySelectorAll(".col");
    if (cols[2]) cols[2].click();
    else shiftRow.click();
    return true;
  });
  console.log("goToShift", toShift);
  await wait(2000);
  // wait for navigation
  for (let i = 0; i < 30; i++) {
    if ((page.url() || "").includes("ShiftInterface")) break;
    await wait(500);
  }
  await waitNoLoading(page);
  console.log("shift url", page.url());

  if (!(page.url() || "").includes("ShiftInterface")) {
    // fallback: from production panel header sometimes has link — or click week/day again
    console.log("WARN: не попали в ShiftInterface, пробуем ещё раз");
    await page.goto(MASTER, { waitUntil: "domcontentloaded" });
    await waitNoLoading(page);
    await page.evaluate(() => {
      const rows = [...document.querySelectorAll(".custom-table-body .table-row")];
      if (rows[0]) rows[0].click();
    });
    await wait(2000);
    await page.evaluate(() => {
      const rows = [...document.querySelectorAll(".custom-table-body .table-row")];
      if (rows[1]) rows[1].click();
    });
    await wait(2000);
    await page.evaluate(() => {
      const rows = [...document.querySelectorAll(".custom-table-body .table-row")];
      const shift =
        rows.find((r) => r.classList.contains("active-row")) || rows[rows.length - 1];
      if (shift) {
        const cols = shift.querySelectorAll(".col");
        (cols[2] || shift).click();
      }
    });
    await wait(3000);
    await waitNoLoading(page);
    console.log("shift url retry", page.url());
  }

  if ((page.url() || "").includes("ShiftInterface")) {
    await shot(page, "25-1-shift-interface-overview.png", []);

    await shot(page, "25-10-shift-table-product-row.png", [
      { selector: "table, .data-table, .shift-information-table, .v-data-table", label: "Продукция" },
    ]);

    await page.evaluate(() => window.scrollBy(0, 300));
    await wait(400);
    await shot(page, "25-11-shift-kpi-rows.png", [
      { selector: "table, .data-table, .shift-information-table, .v-data-table", label: "Показатели" },
    ]);

    if (await clickText(page, "Показать операторов")) {
      await wait(1000);
      await shot(page, "25-9-shift-operators-dialog.png", [
        { text: "Оператор", label: "Операторы" },
      ]);
      await clickText(page, "ОТМЕНА");
      await clickText(page, "Закрыть");
      await esc(page, 2);
      await wait(400);
    }

    if (await clickText(page, "Добавить модель")) {
      await wait(1200);
      await shot(page, "25-2-add-model-dialog.png", [
        { text: "Добавление", label: "Новая модель" },
      ]);
      await clickText(page, "ОТМЕНА");
      await esc(page, 2);
      await wait(400);
    }

    // edit model — pencil in product row
    const editModel = await page.evaluate(() => {
      const pencil = document.querySelector(
        ".mdi-pencil, [class*='pencil'], img[src*='edit'], img[src*='pencil']",
      );
      if (!pencil) return false;
      (pencil.closest("button, .v-btn, .col, span") || pencil).click();
      return true;
    });
    console.log("edit model", editModel);
    if (editModel) {
      await wait(1500);
      await shot(page, "25-3-edit-model-dialog.png", [
        { selector: ".v-dialog--active, .base-dialog", label: "Редактирование" },
      ]);
      await clickText(page, "ОТМЕНА");
      await esc(page, 2);
      await wait(400);
    }

    // delete confirm — trash then cancel
    const delModel = await page.evaluate(() => {
      const trash = document.querySelector(
        ".mdi-delete, .mdi-trash-can, img[src*='delete'], img[src*='trash']",
      );
      if (!trash) return false;
      (trash.closest("button, .v-btn, .col, span") || trash).click();
      return true;
    });
    console.log("delete model", delModel);
    if (delModel) {
      await wait(1000);
      const confirm = await page.evaluate(() => {
        const d = document.querySelector(".v-dialog--active, .base-dialog");
        return d && /удал|подтверд/i.test(d.innerText || "");
      });
      if (confirm) {
        await shot(page, "25-4-delete-model-dialog.png", [
          { selector: ".v-dialog--active, .base-dialog", label: "Удаление" },
        ]);
        await clickText(page, "Отменить");
        await clickText(page, "ОТМЕНА");
        await clickText(page, "Нет");
        await esc(page, 2);
      }
    }

    if (await clickText(page, "Данные для внесения в SAP")) {
      await wait(1200);
      await shot(page, "25-5-sap-dialog.png", [
        { text: "SAP", label: "SAP" },
      ]);
      await esc(page, 2);
      await wait(400);
    }

    if (await clickText(page, "Настройки")) {
      await wait(1200);
      await shot(page, "25-6-settings-dialog.png", [
        { text: "Настрой", label: "Настройки" },
      ]);
      await clickText(page, "ОТМЕНА");
      await esc(page, 2);
      await wait(400);
    }

    if (await clickText(page, "Смена круга")) {
      await wait(1200);
      await shot(page, "25-7-change-circle-dialog.png", [
        { text: "круга", label: "Смена круга" },
      ]);
      await clickText(page, "ОТМЕНА");
      await esc(page, 2);
      await wait(400);
    }

    // распределение времени — карандаш у плашки нераспределённого времени
    const timeDist = await page.evaluate(() => {
      const label = [...document.querySelectorAll("*")].find((n) =>
        /нераспределен|переизбыток|распределен/i.test(n.innerText || "") &&
        (n.innerText || "").length < 120,
      );
      if (!label) return false;
      const pencil =
        label.parentElement?.querySelector(
          ".mdi-pencil, button, .v-btn, img[src*='edit']",
        ) ||
        label.querySelector(".mdi-pencil, button, .v-btn");
      if (pencil) {
        pencil.click();
        return true;
      }
      // click nearby icon
      const icons = document.querySelectorAll(".mdi-pencil");
      if (icons.length) {
        icons[icons.length - 1].click();
        return "icon";
      }
      return false;
    });
    console.log("time distribution", timeDist);
    if (timeDist) {
      await wait(1500);
      const dlg = await page.evaluate(() => {
        const d = document.querySelector(".v-dialog--active, .base-dialog");
        return d && /распределен/i.test(d.innerText || "");
      });
      if (dlg) {
        await shot(page, "25-8-time-distribution-dialog.png", [
          { text: "распределен", label: "Распределение" },
        ]);
        await clickText(page, "ОТМЕНА");
        await esc(page, 2);
      }
    }
  } else {
    console.log("SKIP shift interface — URL:", page.url());
  }

  await browser.close();
  console.log("done");
}

main().catch((e) => {
  console.error("FATAL", e);
  process.exit(1);
});
