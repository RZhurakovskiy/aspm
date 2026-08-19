/**
 * Досъёмка после полного прохода: комментарий/активный простой, дефекты, массовый,
 * при необходимости — валидация/завершение модели.
 * Не трогает «ЗАВЕРШИТЬ СМЕНУ».
 */
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer-core");

const BASE = process.env.ANDON_URL || "http://localhost:8080";
const USER = process.env.ANDON_USER;
const PASS = process.env.ANDON_PASS;
const AREA = process.env.ANDON_AREA_ID || "125";
const PANEL =
  BASE +
  `/LayoutsList/WorkPlaceList/OperatorWorkPlace/ProductionPanel/${AREA}`;
const OUT = path.join(__dirname, "md", "screenshots");
const CHROME = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => fs.existsSync(p));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function hideDevOverlay(page) {
  await page.evaluate(() => {
    document
      .querySelectorAll("iframe#webpack-dev-server-client-overlay")
      .forEach((n) => n.remove());
  });
}

async function waitReady(page, timeout = 60000) {
  await hideDevOverlay(page);
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const ready = await page.evaluate(() => {
      const text = document.body.innerText || "";
      if (location.pathname.toLowerCase().includes("login")) return false;
      const loading =
        text.includes("Загрузка простоев") ||
        text.includes("Загрузка дефектов") ||
        text.includes("Загрузка данных") ||
        (text.includes("УЧАСТОК / СМЕНА") && text.includes("Загрузка..."));
      return (
        text.includes("УЧАСТОК / СМЕНА") &&
        text.includes("ПРОСТОИ") &&
        text.includes("БРАК") &&
        !loading
      );
    });
    if (ready) {
      await wait(1200);
      return true;
    }
    await wait(500);
  }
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

async function shot(page, name, marks, { settle = true } = {}) {
  await hideDevOverlay(page);
  if (settle) await wait(400);
  if (marks && marks.length) await overlay(page, marks);
  await wait(200);
  await page.screenshot({ path: path.join(OUT, name), fullPage: false });
  console.log("saved", name);
  await page.evaluate(() =>
    document.getElementById("andon-guide-overlay")?.remove(),
  );
}

async function clickText(page, text) {
  const ok = await page.evaluate((t) => {
    const needle = t.replace(/\s+/g, " ").toLowerCase();
    const el = Array.from(
      document.querySelectorAll(".v-btn, button, .pp-button, a"),
    ).find((e) =>
      (e.innerText || "").replace(/\s+/g, " ").toLowerCase().includes(needle),
    );
    if (!el) return false;
    el.click();
    return true;
  }, text);
  console.log("clickText", text, ok);
  return ok;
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
  await login(page);
  await page.goto(PANEL, { waitUntil: "domcontentloaded" });
  const ready = await waitReady(page);
  console.log("ready", ready, page.url());

  const noShift = await page.evaluate(() =>
    document.body.innerText.includes("Нет открытой смены"),
  );
  if (noShift) {
    console.log(
      "WARN: на участке снова нет открытой смены (раньше скрипт случайно нажал «ЗАВЕРШИТЬ СМЕНУ»). Откройте смену и модели ещё раз.",
    );
  }

  await shot(page, "20-1-overview.png", []);
  await shot(page, "20-19-downtimes-section.png", [
    { selector: ".downtimes-panel", label: "Простои" },
  ]);
  await page.evaluate(() => {
    const h = [...document.querySelectorAll("*")].find(
      (n) => (n.innerText || "").trim() === "БРАК",
    );
    if (h) h.scrollIntoView({ block: "start" });
  });
  await wait(600);
  await shot(page, "20-22-defects-section.png", [
    { selector: ".defect-registration-panel", label: "Брак / доработка" },
  ]);

  // undo highlight
  await page.evaluate(() => {
    const btn = Array.from(
      document.querySelectorAll(".v-btn, button, .pp-button"),
    ).find((e) =>
      (e.innerText || "").toUpperCase().includes("ОТМЕНИТЬ ПОСЛЕДНЕЕ"),
    );
    if (!btn) return;
    const root = document.createElement("div");
    root.id = "andon-guide-overlay";
    root.setAttribute(
      "style",
      "position:fixed;inset:0;pointer-events:none;z-index:2147483647",
    );
    document.body.appendChild(root);
    const r = btn.getBoundingClientRect();
    const box = document.createElement("div");
    box.setAttribute(
      "style",
      `position:absolute;left:${r.left - 5}px;top:${r.top - 5}px;width:${r.width + 10}px;height:${r.height + 10}px;border:3px solid #e53935;border-radius:8px`,
    );
    root.appendChild(box);
  });
  await page.screenshot({
    path: path.join(OUT, "20-17-undo-last.png"),
    fullPage: false,
  });
  console.log("saved 20-17-undo-last.png");
  await page.evaluate(() =>
    document.getElementById("andon-guide-overlay")?.remove(),
  );

  // комментарий к обычному простою
  const dt = await page.evaluate(() => {
    const cards = [...document.querySelectorAll(".downtimes-panel__card")];
    for (const card of cards) {
      const t = (card.innerText || "").toLowerCase();
      if (/аварийн/.test(t)) continue;
      if (card.querySelector(".downtimes-panel__card-chip")) continue;
      if (card.disabled) continue;
      card.click();
      return (card.innerText || "").slice(0, 40);
    }
    return null;
  });
  console.log("downtime", dt);
  if (dt) {
    await wait(1200);
    const kind = await page.evaluate(
      () =>
        document.querySelector(".v-dialog--active, .base-dialog")?.innerText ||
        "",
    );
    if (/комментарий/i.test(kind)) {
      await shot(page, "20-8-comment-dialog.png", [
        { text: "Комментарий", label: "Комментарий" },
      ], { settle: false });
      await page.evaluate(() => {
        const ta = document.querySelector("textarea");
        if (ta) {
          ta.focus();
          ta.value = "тест инструкции";
          ta.dispatchEvent(new Event("input", { bubbles: true }));
        }
      });
      await clickText(page, "СОХРАНИТЬ");
      await wait(1500);
      await waitReady(page);
      await shot(page, "20-10-active-downtime-card.png", [
        { selector: ".downtimes-panel__card-timer", label: "Таймер" },
      ]);
      await page.evaluate(() => {
        const active = [
          ...document.querySelectorAll(".downtimes-panel__card"),
        ].find((c) => c.querySelector(".downtimes-panel__card-timer"));
        if (active) active.click();
      });
      await wait(1000);
    } else {
      console.log("dialog was", kind.slice(0, 80));
      await clickText(page, "ОТМЕНИТЬ");
      await page.keyboard.press("Escape");
    }
  }

  await page.evaluate(() => {
    const h = [...document.querySelectorAll("*")].find(
      (n) => (n.innerText || "").trim() === "БРАК",
    );
    if (h) h.scrollIntoView({ block: "start" });
  });
  await wait(500);
  if (await clickText(page, "ПРОЧЕЕ")) {
    await wait(1000);
    await shot(page, "20-11-defects-second-level.png", [
      { selector: ".defect-registration-panel", label: "Прочее" },
    ]);
    await clickText(page, "НАЗАД");
    await wait(600);
  }

  const defected = await page.evaluate(() => {
    const panel = document.querySelector(".defect-registration-panel");
    if (!panel) return null;
    const btns = [...panel.querySelectorAll("button, .v-btn, .pp-button")];
    const card = btns.find((c) => {
      const t = (c.innerText || "").replace(/\s+/g, " ").trim();
      return (
        t &&
        !/массовый|прочее|назад|отмен/i.test(t) &&
        t.length < 60
      );
    });
    if (!card) return null;
    card.click();
    return card.innerText.slice(0, 40);
  });
  console.log("defect", defected);
  if (defected) {
    await wait(1500);
    await shot(page, "20-16-defect-registered.png", [
      { selector: ".defect-registration-panel", label: "Зафиксирован" },
    ]);
  }

  if (await clickText(page, "МАССОВЫЙ ДЕФЕКТ")) {
    await wait(1000);
    await shot(page, "20-12-mass-defect-dialog.png", [
      { text: "Массовый дефект", label: "Массовый дефект" },
    ], { settle: false });
    await clickText(page, "ОТМЕНА");
    await page.keyboard.press("Escape");
  }

  // наработка: валидация + завершена (если есть модели)
  if (!noShift && (await clickText(page, "НАРАБОТКА"))) {
    await wait(1500);
    await shot(page, "20-4-production-output-dialog.png", [
      { text: "НАРАБОТКА", label: "Наработка" },
    ], { settle: false });

    const finishBtn = await page.evaluate(() => {
      const b = Array.from(document.querySelectorAll("button, .v-btn")).find(
        (e) => {
          const t = (e.innerText || "").replace(/\s+/g, " ").trim().toLowerCase();
          return t === "завершить";
        },
      );
      if (!b) return false;
      b.click();
      return true;
    });
    if (finishBtn) {
      await wait(800);
      await shot(page, "20-6-validation-error.png", [
        { text: "НАРАБОТКА", label: "Ошибка" },
      ], { settle: false });
    }

    await page.evaluate(() => {
      const enter = Array.from(document.querySelectorAll("button, .v-btn")).find(
        (e) => (e.innerText || "").includes("Ввести"),
      );
      if (enter) enter.click();
    });
    await wait(600);
    await page.evaluate(() => {
      const input = [
        ...document.querySelectorAll(
          ".v-dialog--active input, .base-dialog input, input",
        ),
      ].find((i) => i.offsetParent !== null);
      if (input) {
        input.focus();
        input.value = "1";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
    await clickText(page, "Сохранить");
    await wait(800);
    await page.evaluate(() => {
      const b = Array.from(document.querySelectorAll("button, .v-btn")).find(
        (e) =>
          (e.innerText || "").replace(/\s+/g, " ").trim().toLowerCase() ===
          "завершить",
      );
      if (b) b.click();
    });
    await wait(1500);
    await shot(page, "20-18-finish-model.png", [
      { text: "НАРАБОТКА", label: "Завершена" },
    ], { settle: false });
    await page.keyboard.press("Escape");
  }

  await browser.close();
  console.log("done");
}

main().catch((e) => {
  console.error("FATAL", e);
  process.exit(1);
});
