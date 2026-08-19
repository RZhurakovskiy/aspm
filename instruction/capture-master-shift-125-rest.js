/**
 * Досъёмка: 23-5/6/7 и 25-3/4 (иконки edit/delete).
 * Не кликает верхнее меню «Настройки». Не закрывает смену.
 *
 *   ANDON_USER=… ANDON_PASS=… node instruction/capture-master-shift-125-rest.js
 */
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer-core");

const BASE = process.env.ANDON_URL || "http://localhost:8080";
const USER = process.env.ANDON_USER;
const PASS = process.env.ANDON_PASS;
const AREA = process.env.ANDON_AREA_ID || "125";
const SHIFT_ID = process.env.ANDON_SHIFT_ID || "8785";
const MASTER =
  BASE +
  `/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/${AREA}`;
const SHIFT =
  BASE +
  `/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/ShiftInterface/${SHIFT_ID}`;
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

async function waitReady(page, timeout = 90000) {
  await hideDev(page);
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const ok = await page.evaluate(() => {
      const t = document.body.innerText || "";
      if (location.pathname.toLowerCase().includes("login")) return false;
      if (t.includes("Загрузка данных. Ожидайте")) return false;
      if (t.includes("Загрузка данных...")) return false;
      return (
        t.includes("№ НЕДЕЛИ") ||
        t.includes("Добавить модель") ||
        t.includes("ДОБАВИТЬ МОДЕЛЬ") ||
        t.includes("Смена")
      );
    });
    if (ok) {
      await wait(1200);
      return true;
    }
    await wait(400);
  }
  await wait(1200);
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
      } else if (mark.selector) {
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
  await wait(350);
  if (marks && marks.length) await overlay(page, marks);
  await wait(200);
  await page.screenshot({ path: path.join(OUT, name), fullPage: false });
  console.log("saved", name);
  await clearOverlay(page);
}

async function clickBtnExact(page, text) {
  const ok = await page.evaluate((t) => {
    const needle = t.replace(/\s+/g, " ").toLowerCase();
    const el = Array.from(
      document.querySelectorAll(".v-btn, button, .pp-button"),
    ).find((e) => {
      const txt = (e.innerText || "").replace(/\s+/g, " ").trim().toLowerCase();
      if (txt !== needle && !txt.includes(needle)) return false;
      // не верхнее меню
      if (e.closest("header, .v-app-bar, .v-toolbar, nav")) return false;
      return true;
    });
    if (!el || el.disabled) return false;
    el.click();
    return true;
  }, text);
  console.log("clickBtn", text, ok);
  return ok;
}

async function esc(page, n = 2) {
  for (let i = 0; i < n; i++) {
    await page.keyboard.press("Escape");
    await wait(300);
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
  await wait(800);
}

async function expandToShift(page) {
  await page.evaluate(() => {
    const rows = [...document.querySelectorAll(".custom-table-body .table-row")];
    if (rows[0]) rows[0].click();
  });
  await wait(2200);
  await page.evaluate(() => {
    const rows = [...document.querySelectorAll(".custom-table-body .table-row")];
    if (rows[1]) rows[1].click();
  });
  await wait(2200);
}

async function main() {
  if (!USER || !PASS) throw new Error("ANDON_USER / ANDON_PASS");
  fs.mkdirSync(OUT, { recursive: true });
  // удалить ошибочный 25-6 (клик в верхнее меню)
  const badSettings = path.join(OUT, "25-6-settings-dialog.png");
  if (fs.existsSync(badSettings)) {
    fs.unlinkSync(badSettings);
    console.log("removed bad 25-6-settings-dialog.png");
  }

  const browser = await puppeteer.launch({
    headless: true,
    executablePath: CHROME,
    defaultViewport: { width: 1440, height: 900 },
    args: ["--lang=ru-RU"],
  });
  const page = await browser.newPage();
  page.setDefaultTimeout(45000);
  await login(page);

  // —— Master report ——
  await page.goto(MASTER, { waitUntil: "domcontentloaded" });
  await waitReady(page);
  await expandToShift(page);

  // 23-6: клик по колонке брака/простоя у строки смены (зелёная active-row)
  const detail = await page.evaluate(() => {
    const shift =
      document.querySelector(".custom-table-body .table-row.active-row") ||
      [...document.querySelectorAll(".custom-table-body .table-row")].pop();
    if (!shift) return "no-shift-row";
    const cols = [...shift.querySelectorAll(".col")];
    // колонки с @click.stop на scrap/downtime — примерно 6–10 по порядку
    // ищем ячейки с ненулевым хендлером: кликаем 6–11-ю
    for (const idx of [6, 7, 10, 11, 5]) {
      if (cols[idx]) {
        cols[idx].click();
        return `col-${idx}:${(cols[idx].innerText || "").trim()}`;
      }
    }
    return "no-col";
  });
  console.log("detail", detail);
  await wait(1500);
  const hasDetail = await page.evaluate(() => {
    const d = document.querySelector(".v-dialog--active, .base-dialog");
    if (!d) return false;
    const t = d.innerText || "";
    return /брак|прост|расшифр|детал|истор|тип|мин/i.test(t);
  });
  if (hasDetail) {
    await shot(page, "23-6-scrap-nrft-detail-dialog.png", [
      { selector: ".v-dialog--active, .base-dialog", label: "Расшифровка" },
    ]);
    await esc(page);
  } else {
    console.log("skip 23-6 — окно не открылось (возможно пустые данные)");
    await esc(page, 1);
  }

  // 23-5 edit
  const edit = await page.evaluate(() => {
    const img = document.querySelector(
      'img[alt="Edit Icon"], img[src*="square-edit-outline-custom-black"]',
    );
    if (!img) return false;
    (img.closest("button") || img).click();
    return true;
  });
  console.log("edit shift", edit);
  if (edit) {
    await wait(1500);
    await shot(page, "23-5-edit-shift-dialog.png", [
      { selector: ".v-dialog--active, .base-dialog", label: "Редактирование" },
    ]);
    await clickBtnExact(page, "ОТМЕНА");
    await esc(page);
  }

  // 23-7 delete confirm — cancel
  const del = await page.evaluate(() => {
    const img = document.querySelector(
      'img[alt="Delete Icon"], img[src*="delete-outline.svg"]',
    );
    if (!img) return false;
    (img.closest("button") || img).click();
    return true;
  });
  console.log("delete shift", del);
  if (del) {
    await wait(1200);
    await shot(page, "23-7-delete-shift-dialog.png", [
      { selector: ".v-dialog--active, .base-dialog", label: "Удаление" },
    ]);
    await clickBtnExact(page, "Отменить");
    await clickBtnExact(page, "ОТМЕНА");
    await clickBtnExact(page, "Нет");
    await clickBtnExact(page, "Отмена");
    await esc(page);
  }

  // 23-3: только если видна кнопка «показать открытые смены»
  if (await clickBtnExact(page, "показать открытые смены")) {
    await wait(1200);
    await shot(page, "23-3-open-shift-window.png", [
      { selector: ".v-dialog--active, .base-dialog", label: "Открытые смены" },
    ]);
    await esc(page);
  } else {
    console.log("skip 23-3 — кнопка «показать открытые смены» скрыта (status=true)");
  }

  // —— Shift interface ——
  await page.goto(SHIFT, { waitUntil: "domcontentloaded" });
  await waitReady(page);
  console.log("shift", page.url());

  // 25-3 edit model — первая иконка редактирования в строке Продукция
  const editModel = await page.evaluate(() => {
    const btn =
      document.querySelector(
        ".snapshot-model-action-buttons .v-btn .v-icon.mdi-square-edit-outline",
      ) ||
      document.querySelector(
        'img[src*="square-edit-outline-custom-white"], .v-image[style*="square-edit"]',
      );
    if (!btn) {
      // любой edit в таблице
      const imgs = [
        ...document.querySelectorAll(
          'img[src*="square-edit"], .v-image__image[style*="square-edit"]',
        ),
      ];
      const target = imgs[0];
      if (!target) return false;
      (target.closest("button, .v-btn") || target).click();
      return "img-fallback";
    }
    (btn.closest("button, .v-btn") || btn).click();
    return true;
  });
  console.log("edit model", editModel);
  if (editModel) {
    await wait(2000);
    const ok = await page.evaluate(() => {
      const d = document.querySelector(".v-dialog--active, .base-dialog");
      return d && /редакт|модел/i.test(d.innerText || "");
    });
    if (ok) {
      await shot(page, "25-3-edit-model-dialog.png", [
        { selector: ".v-dialog--active, .base-dialog", label: "Редактирование" },
      ]);
      await clickBtnExact(page, "ОТМЕНА");
      await esc(page);
    } else {
      console.log("edit model dialog not found");
      await esc(page);
    }
  }

  // 25-4 delete model confirm
  const delModel = await page.evaluate(() => {
    const img = document.querySelector(
      'img[src*="delete-outline-custom-white"], .v-image__image[style*="delete-outline-custom-white"]',
    );
    if (!img) {
      const imgs = [...document.querySelectorAll('img[src*="delete-outline"]')];
      if (!imgs.length) return false;
      (imgs[0].closest("button, .v-btn") || imgs[0]).click();
      return "fallback";
    }
    (img.closest("button, .v-btn") || img).click();
    return true;
  });
  console.log("delete model", delModel);
  if (delModel) {
    await wait(1200);
    const ok = await page.evaluate(() => {
      const d = document.querySelector(".v-dialog--active, .base-dialog");
      return d && /удал/i.test(d.innerText || "");
    });
    if (ok) {
      await shot(page, "25-4-delete-model-dialog.png", [
        { selector: ".v-dialog--active, .base-dialog", label: "Удаление" },
      ]);
      await clickBtnExact(page, "Отменить");
      await clickBtnExact(page, "ОТМЕНА");
      await clickBtnExact(page, "Нет");
      await esc(page);
    } else {
      await esc(page);
    }
  }

  // 25-8 time distribution — только aria-label / mdi-pencil рядом с плашкой
  const timeDist = await page.evaluate(() => {
    const byAria = document.querySelector(
      '[aria-label="Распределение времени"]',
    );
    if (byAria) {
      byAria.click();
      return "aria";
    }
    const banner = [...document.querySelectorAll("*")].find(
      (n) =>
        /НЕРАСПРЕДЕЛЕННОЕ ВРЕМЯ|ПЕРЕИЗБЫТОК ВРЕМЕНИ/i.test(n.innerText || "") &&
        (n.innerText || "").length < 100,
    );
    if (!banner) return false;
    const wrap = banner.parentElement;
    const pencil = wrap?.querySelector(
      '[aria-label="Распределение времени"], .mdi-pencil, button',
    );
    if (pencil) {
      pencil.click();
      return "near-banner";
    }
    return false;
  });
  console.log("timeDist", timeDist);
  if (timeDist) {
    await wait(2000);
    const ok = await page.evaluate(() => {
      const d = document.querySelector(".v-dialog--active, .base-dialog");
      return d && /распределен/i.test(d.innerText || "");
    });
    if (ok) {
      await shot(page, "25-8-time-distribution-dialog.png", [
        { text: "аспределен", label: "Распределение" },
      ]);
      await clickBtnExact(page, "ОТМЕНА");
      await esc(page);
    } else {
      console.log("skip 25-8 — нет окна (многопоточный режим?)");
      await esc(page, 1);
    }
  } else {
    console.log("skip 25-8 — нет карандаша (однопоточная смена)");
  }

  // 25-6 / 25-7 только если кнопки есть в панели (не в header)
  if (await clickBtnExact(page, "Настройки")) {
    await wait(1500);
    const ok = await page.evaluate(() => {
      const d = document.querySelector(".v-dialog--active, .base-dialog");
      return (
        d &&
        /Настройки/.test(d.innerText || "") &&
        /запуск|завершен|следующ/i.test(d.innerText || "")
      );
    });
    if (ok) {
      await shot(page, "25-6-settings-dialog.png", [
        { selector: ".v-dialog--active, .base-dialog", label: "Настройки" },
      ]);
      await clickBtnExact(page, "ОТМЕНА");
    } else {
      console.log("skip 25-6 — попали не в настройки смены");
    }
    await esc(page);
  } else {
    console.log("skip 25-6 — кнопки нет (не многопоточный участок)");
  }

  if (await clickBtnExact(page, "Смена круга")) {
    await wait(1500);
    await shot(page, "25-7-change-circle-dialog.png", [
      { selector: ".v-dialog--active, .base-dialog", label: "Смена круга" },
    ]);
    await clickBtnExact(page, "ОТМЕНА");
    await esc(page);
  } else {
    console.log("skip 25-7 — кнопки нет");
  }

  if (await clickBtnExact(page, "Данные для внесения в SAP")) {
    await wait(2000);
    await shot(page, "25-5-sap-dialog.png", [
      { text: "SAP", label: "SAP" },
    ]);
    await esc(page);
  } else {
    console.log("skip 25-5 — SAP только для площадки Bor");
  }

  await browser.close();
  console.log("done");
}

main().catch((e) => {
  console.error("FATAL", e);
  process.exit(1);
});
