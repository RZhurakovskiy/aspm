/**
 * Недостающие/неверные кадры контрольных точек: окна по заголовку.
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

async function hideOverlay(page) {
  await page.evaluate(() => {
    document
      .querySelectorAll("iframe#webpack-dev-server-client-overlay")
      .forEach((n) => n.remove());
  });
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
        const dialogs = [...document.querySelectorAll(".v-dialog--active")];
        el =
          [...dialogs]
            .reverse()
            .find((d) => d.innerText.includes(mark.text)) ||
          dialogs[dialogs.length - 1] ||
          null;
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

async function shot(page, name, marks) {
  await hideOverlay(page);
  if (marks && marks.length) await overlay(page, marks);
  await wait(150);
  await page.screenshot({
    path: path.join(OUT, name),
    fullPage: false,
  });
  console.log("saved", name);
  await page.evaluate(() =>
    document.getElementById("andon-guide-overlay")?.remove(),
  );
}

async function waitText(page, text, timeout = 12000) {
  await page.waitForFunction(
    (t) => document.body.innerText.toLowerCase().includes(t.toLowerCase()),
    { timeout },
    text,
  );
}

async function clickTitle(page, title) {
  const ok = await page.evaluate((t) => {
    const el = document.querySelector(`[title="${t}"]`);
    if (!el) return false;
    el.click();
    return true;
  }, title);
  console.log("clickTitle", title, ok);
  return ok;
}

async function clickText(page, selector, text) {
  const ok = await page.evaluate(
    (sel, t) => {
      const needle = t.replace(/\s+/g, " ").toLowerCase();
      const el = Array.from(document.querySelectorAll(sel)).find((e) =>
        (e.innerText || "")
          .replace(/\s+/g, " ")
          .toLowerCase()
          .includes(needle),
      );
      if (!el) return false;
      el.click();
      return true;
    },
    selector,
    text,
  );
  console.log("clickText", text, ok);
  return ok;
}

async function esc(page, n = 1) {
  for (let i = 0; i < n; i++) {
    await page.keyboard.press("Escape");
    await wait(350);
  }
}

async function openControlPoints(page) {
  await page.goto(BASE + "/LayoutsList/ControlPoints/11", {
    waitUntil: "domcontentloaded",
  });
  await page.waitForSelector('[title="Типы простоев"]', { timeout: 40000 });
  await wait(800);
}

async function openDowntimeTypes(page) {
  await clickTitle(page, "Типы простоев");
  await page.waitForSelector('[title="Добавить настройку"]', { timeout: 20000 });
  await wait(400);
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

  await openControlPoints(page);

  // --- 14-16 добавить настройку ---
  try {
    await openDowntimeTypes(page);
    await clickTitle(page, "Добавить настройку");
    await waitText(page, "Список настроек", 8000);
    await clickText(page, ".v-dialog--active .v-btn", "Добавить");
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll(".v-dialog--active")].some((d) =>
          d.innerText.includes("ОТМЕНА"),
        ),
      { timeout: 8000 },
    );
    await wait(400);
    await shot(page, "14-16-downtime-add-option-dialog.png", [
      { text: "ОТМЕНА", label: "Добавить настройку" },
    ]);
  } catch (e) {
    console.log("skip 14-16", e.message);
  }
  await esc(page, 3);

  await openControlPoints(page);

  // --- 14-12 отображение дефектов ---
  await clickTitle(page, "Типы дефектов");
  await wait(1500);
  await clickText(page, ".v-btn", "Настроить отображение дефектов");
  try {
    await waitText(page, "Сохранить", 8000);
    await wait(500);
    await shot(page, "14-12-defects-display-settings.png", [
      { selector: ".v-card.pa-4", label: "Отображение дефектов" },
    ]);
  } catch (e) {
    console.log("skip 14-12", e.message);
  }

  await browser.close();
  console.log("done");
}

main().catch((e) => {
  console.error("FATAL", e);
  process.exit(1);
});
