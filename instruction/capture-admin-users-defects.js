/**
 * Съёмка администрирования пользователей и дефектов — ждём данные в таблице.
 *
 *   ANDON_USER=… ANDON_PASS=… node instruction/capture-admin-users-defects.js
 */
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer-core");

const BASE = process.env.ANDON_URL || "http://localhost:8080";
const USER = process.env.ANDON_USER;
const PASS = process.env.ANDON_PASS;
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

async function login(page) {
  await page.goto(BASE + "/login", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("button.login-card__submit", { timeout: 20000 });
  const u = "input.login-card__field:not(.login-card__field--password)";
  const p = "input.login-card__field--password, input[type=password]";
  await page.click(u, { clickCount: 3 });
  await page.type(u, USER, { delay: 5 });
  await page.click(p, { clickCount: 3 });
  await page.type(p, PASS, { delay: 5 });
  await page.click("button.login-card__submit");
  await page.waitForFunction(
    () => !location.pathname.toLowerCase().includes("login"),
    { timeout: 40000 },
  );
  await wait(800);
}

async function waitTableRows(page, minRows = 1, timeout = 90000) {
  await hideDev(page);
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const n = await page.evaluate(() => {
      const t = document.body.innerText || "";
      if (/Загрузка\.\.\./.test(t) && t.includes("%")) return -1;
      if (t.includes("Загрузка данных")) return -1;
      const skel = document.querySelector(
        ".v-skeleton-loader, .v-progress-linear--active",
      );
      if (skel && skel.offsetParent !== null) return -1;
      const rows = document.querySelectorAll(
        "table tbody tr, .v-data-table tbody tr, .defects-table tbody tr",
      );
      // filter empty "no data" single rows
      const real = [...rows].filter((r) => {
        const txt = (r.innerText || "").trim();
        return (
          txt &&
          !/отсутств|нет данных|no data/i.test(txt) &&
          txt.length > 2
        );
      });
      return real.length;
    });
    if (n >= minRows) {
      await wait(1500);
      return n;
    }
    await wait(500);
  }
  console.log("waitTableRows timeout");
  return 0;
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
      if (mark.selector) el = document.querySelector(mark.selector);
      if (!el && mark.text) {
        el = [...document.querySelectorAll("button, .v-btn, *")].find(
          (n) =>
            (n.innerText || "").replace(/\s+/g, " ").includes(mark.text) &&
            (n.innerText || "").length < 80,
        );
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
  await wait(300);
  if (marks && marks.length) await overlay(page, marks);
  await wait(200);
  await page.screenshot({ path: path.join(OUT, name), fullPage: false });
  console.log("saved", name);
  await clearOverlay(page);
}

async function clickText(page, text) {
  return page.evaluate((t) => {
    const needle = t.replace(/\s+/g, " ").toLowerCase();
    const el = [...document.querySelectorAll(".v-btn, button")].find((e) => {
      if (e.closest("header.app-nav, .v-app-bar")) return false;
      return (e.innerText || "")
        .replace(/\s+/g, " ")
        .toLowerCase()
        .includes(needle);
    });
    if (!el || el.disabled) return false;
    el.click();
    return true;
  }, text);
}

async function esc(page) {
  await page.keyboard.press("Escape");
  await wait(400);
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

  // —— Users ——
  await page.goto(BASE + "/NewUser/", { waitUntil: "domcontentloaded" });
  const userRows = await waitTableRows(page, 3);
  console.log("user rows", userRows);
  await shot(page, "50-1-users-list.png", [
    { text: "Добавить пользователя", label: "Добавить" },
  ]);

  if (await clickText(page, "Добавить пользователя")) {
    await wait(1200);
    await shot(page, "50-2-add-user-dialog.png", [
      { selector: ".v-dialog--active, .base-dialog", label: "Новый пользователь" },
    ]);
    await clickText(page, "ОТМЕНА");
    await clickText(page, "Отмена");
    await esc(page);
  }

  // change password icon
  const lock = await page.evaluate(() => {
    const btn = document.querySelector(
      ".mdi-lock-reset, button .mdi-lock-reset",
    );
    if (!btn) return false;
    (btn.closest("button, .v-btn") || btn).click();
    return true;
  });
  console.log("lock", lock);
  if (lock) {
    await wait(1000);
    await shot(page, "50-3-change-password-dialog.png", [
      { selector: ".v-dialog--active, .base-dialog", label: "Смена пароля" },
    ]);
    await clickText(page, "отмена");
    await clickText(page, "ОТМЕНА");
    await esc(page);
  }

  // delete confirm
  const delUser = await page.evaluate(() => {
    const img = document.querySelector('img[src*="delete-outline"]');
    if (!img) {
      const btns = [...document.querySelectorAll("table .v-btn")];
      // last action btn of first data row often delete
      if (btns.length < 2) return false;
      btns[1].click();
      return "fallback";
    }
    (img.closest("button, .v-btn") || img).click();
    return true;
  });
  console.log("del user", delUser);
  if (delUser) {
    await wait(1000);
    const ok = await page.evaluate(() => {
      const d = document.querySelector(".v-dialog--active, .base-dialog");
      return d && /удал/i.test(d.innerText || "");
    });
    if (ok) {
      await shot(page, "50-5-delete-user-dialog.png", [
        { selector: ".v-dialog--active, .base-dialog", label: "Удаление" },
      ]);
      await clickText(page, "отменить");
      await clickText(page, "ОТМЕНА");
      await clickText(page, "Отмена");
      await esc(page);
    }
  }

  // —— Defects ——
  await page.goto(BASE + "/DefectsAdministration/", {
    waitUntil: "domcontentloaded",
  });
  const defRows = await waitTableRows(page, 2);
  console.log("defect rows", defRows);
  await shot(page, "51-1-defects-administration.png", [
    { text: "Добавить дефект первого уровня", label: "1-й уровень" },
  ]);

  // expand first row
  const expanded = await page.evaluate(() => {
    const chevron = document.querySelector(
      "table tbody tr .mdi-chevron-down, table tbody tr .mdi-chevron-right, table tbody tr button",
    );
    // click expand on first data row — often first cell or icon
    const row = document.querySelector("table tbody tr");
    if (!row) return false;
    const btn =
      row.querySelector(".v-btn, button, .mdi-chevron-down, .mdi-chevron-right") ||
      row.querySelector("td");
    if (!btn) return false;
    (btn.closest("button, .v-btn, td") || btn).click();
    return true;
  });
  console.log("expand", expanded);
  await wait(2000);
  await shot(page, "51-5-defects-second-level-expanded.png", [
    { text: "Добавить дефект второго уровня", label: "2-й уровень" },
  ]);

  if (await clickText(page, "Добавить дефект первого уровня")) {
    await wait(1000);
    await shot(page, "51-2-add-defect-dialog.png", [
      { selector: ".v-dialog--active, .base-dialog", label: "1-й уровень" },
    ]);
    await clickText(page, "ОТМЕНА");
    await clickText(page, "Отмена");
    await esc(page);
  }

  if (await clickText(page, "Добавить дефект второго уровня")) {
    await wait(1000);
    await shot(page, "51-3-add-second-level-defect-dialog.png", [
      { selector: ".v-dialog--active, .base-dialog", label: "2-й уровень" },
    ]);
    await clickText(page, "ОТМЕНА");
    await clickText(page, "Отмена");
    await esc(page);
  }

  // edit first level
  const edit1 = await page.evaluate(() => {
    const pencil = document.querySelector(
      'img[src*="edit"], .mdi-pencil, .mdi-square-edit-outline',
    );
    if (!pencil) return false;
    (pencil.closest("button, .v-btn") || pencil).click();
    return true;
  });
  console.log("edit L1", edit1);
  if (edit1) {
    await wait(1000);
    const ok = await page.evaluate(() => {
      const d = document.querySelector(".v-dialog--active, .base-dialog");
      return d && /редакт|дефект/i.test(d.innerText || "");
    });
    if (ok) {
      await shot(page, "51-4-edit-defect-dialog.png", [
        { selector: ".v-dialog--active, .base-dialog", label: "Редактирование" },
      ]);
      await clickText(page, "ОТМЕНА");
      await clickText(page, "Отмена");
      await esc(page);
    }
  }

  await browser.close();
  console.log("done");
}

main().catch((e) => {
  console.error("FATAL", e);
  process.exit(1);
});
