/**
 * Пересъёмка первых экранов документации (без лоадера):
 *   30-1 техлисты, 31-1 упаковка, 32-1 входной контроль
 * плюс подсказки поиска, если ещё нет.
 *
 *   ANDON_USER=… ANDON_PASS=… node instruction/capture-docs-empty.js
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

const PAGES = [
  {
    path: "/TechnicalLists/",
    empty: "30-1-technical-lists-empty.png",
    emptyLabel: "Поиск техлиста",
    search: "30-2-search-suggestions.png",
    searchLabel: "Подсказки",
    readyText: "Технические листы",
  },
  {
    path: "/PackingInstructions/",
    empty: "31-1-packing-instructions-empty.png",
    emptyLabel: "Поиск инструкции",
    search: "31-3-packing-search-suggestions.png",
    searchLabel: "Подсказки",
    readyText: "Инструкция по упаковке",
  },
  {
    path: "/TechnicalDrawingsBk/",
    empty: "32-1-input-control-empty.png",
    emptyLabel: "Поиск документа",
    search: "32-3-input-control-search.png",
    searchLabel: "Подсказки",
    readyText: "Входной контроль",
  },
];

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

async function waitPageReady(page, readyText, timeout = 90000) {
  await hideDev(page);
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const ok = await page.evaluate((needle) => {
      const t = document.body.innerText || "";
      if (location.pathname.toLowerCase().includes("login")) return false;
      // сплэш приложения
      if (/Загрузка\.\.\./.test(t) && t.includes("%")) return false;
      if (t.includes("Загрузка данных. Ожидайте")) return false;
      const hasSearch =
        !!document.querySelector(
          'input[type="text"], .v-text-field input, .v-autocomplete input',
        ) || /Введите название|артикул|файл/i.test(t);
      const hasTitle = new RegExp(needle, "i").test(t);
      return hasSearch && hasTitle;
    }, readyText);
    if (ok) {
      await wait(1200);
      return true;
    }
    await wait(400);
  }
  console.log("waitPageReady timeout", page.url());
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
      if (mark.selector) el = document.querySelector(mark.selector);
      if (!el && mark.text) {
        el = [...document.querySelectorAll("*")].find(
          (n) =>
            (n.innerText || "").includes(mark.text) &&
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

async function typeInSearch(page, text) {
  const focused = await page.evaluate(() => {
    const input =
      document.querySelector(".v-autocomplete input") ||
      document.querySelector(".v-text-field input:not([type=hidden])") ||
      document.querySelector('input[type="text"]');
    if (!input) return false;
    input.focus();
    input.click();
    return true;
  });
  if (!focused) return false;
  await wait(200);
  // clear + type
  await page.keyboard.down("Control");
  await page.keyboard.press("A");
  await page.keyboard.up("Control");
  await page.keyboard.press("Backspace");
  await page.type(
    "input:focus, .v-autocomplete input, .v-text-field input:not([type=hidden])",
    text,
    { delay: 40 },
  );
  return true;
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

  for (const spec of PAGES) {
    console.log("→", spec.path);
    await page.goto(BASE + spec.path, { waitUntil: "domcontentloaded" });
    await waitPageReady(page, spec.readyText);

    // empty overview — всегда перезаписываем (сейчас там лоадер)
    await shot(page, spec.empty, [
      {
        selector:
          ".v-autocomplete, .v-text-field, input[type=text], .search-field",
        label: spec.emptyLabel,
      },
    ]);

    // search suggestions
    const typed = await typeInSearch(page, "a");
    console.log("typed search", typed);
    await wait(1500);
    const hasMenu = await page.evaluate(() => {
      const menu = document.querySelector(
        ".v-menu__content, .v-autocomplete__content, .v-list",
      );
      return !!(menu && menu.offsetParent !== null && menu.innerText.trim());
    });
    if (hasMenu) {
      await shot(page, spec.search, [
        {
          selector:
            ".v-menu__content.menuable__content__active, .v-autocomplete__content, .v-menu__content",
          label: spec.searchLabel,
        },
      ]);
    } else {
      console.log("skip search suggestions — меню не открылось");
    }

    await page.keyboard.press("Escape");
    await wait(400);
  }

  await browser.close();
  console.log("done");
}

main().catch((e) => {
  console.error("FATAL", e);
  process.exit(1);
});
