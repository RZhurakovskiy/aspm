/**
 * Безопасные кадры рабочего места оператора (без старта модели / фиксации / включения простоя).
 * Открывает окна и закрывает ОТМЕНА / Escape.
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
        const dialogs = [...document.querySelectorAll(".v-dialog--active, .base-dialog")];
        el =
          [...dialogs]
            .reverse()
            .find((d) => d.innerText.includes(mark.text)) ||
          dialogs[dialogs.length - 1] ||
          null;
      } else if (mark.all) {
        el = document.querySelector(mark.selector);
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

async function clickText(page, text) {
  const ok = await page.evaluate((t) => {
    const needle = t.replace(/\s+/g, " ").toLowerCase();
    const el = Array.from(
      document.querySelectorAll(".v-btn, button, .pp-button, a, .add-button"),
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

async function esc(page, n = 1) {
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

async function getLayoutId(page) {
  // На стенде раньше стабильно работал id=11 (AVO - Калуга)
  const hardcoded = process.env.ANDON_LAYOUT_ID || "11";
  await page.goto(BASE + "/LayoutsList/WorkPlaceList/" + hardcoded, {
    waitUntil: "domcontentloaded",
  });
  await wait(1500);
  const ok = await page.evaluate(
    () =>
      !!document.querySelector(".workplace-link") ||
      document.body.innerText.includes("Участок"),
  );
  if (ok) return hardcoded;
  await page.goto(BASE + "/LayoutsList/", { waitUntil: "networkidle2" });
  await wait(2000);
  await page.waitForSelector(".layout-card", { timeout: 40000 });
  return page.evaluate(() => {
    const a = document.querySelector('a[href*="WorkPlaceList"]');
    if (a) {
      const m = (a.getAttribute("href") || "").match(/WorkPlaceList\/(\d+)/);
      if (m) return m[1];
    }
    return "11";
  });
}

async function openBestWorkplace(page, layoutId) {
  await page.goto(BASE + "/LayoutsList/WorkPlaceList/" + layoutId, {
    waitUntil: "networkidle2",
  });
  await wait(1200);
  const links = await page.$$(".workplace-link");
  console.log("workplaces", links.length);
  for (let i = 0; i < links.length; i++) {
    await page.goto(BASE + "/LayoutsList/WorkPlaceList/" + layoutId, {
      waitUntil: "networkidle2",
    });
    await wait(800);
    const tiles = await page.$$(".workplace-link");
    if (!tiles[i]) continue;
    await tiles[i].click();
    await wait(2000);
    const state = await page.evaluate(() => ({
      url: location.pathname,
      noShift: document.body.innerText.includes("Нет открытой смены"),
      hasDowntime: !!document.querySelector(".downtimes-panel__card"),
      hasDefect: !!document.querySelector(".defect-registration-panel"),
      hasMaster: !!document.querySelector(".work-batch-panel__sub"),
      bodyHint: (document.body.innerText || "").slice(0, 200),
    }));
    console.log("tile", i, state);
    if (!state.noShift) return state;
  }
  // fallback: first tile already opened last, or open first
  await page.goto(BASE + "/LayoutsList/WorkPlaceList/" + layoutId, {
    waitUntil: "networkidle2",
  });
  await wait(800);
  const first = await page.$(".workplace-link");
  if (first) {
    await first.click();
    await wait(2000);
  }
  return page.evaluate(() => ({
    url: location.pathname,
    noShift: document.body.innerText.includes("Нет открытой смены"),
    hasDowntime: !!document.querySelector(".downtimes-panel__card"),
    hasMaster: !!document.querySelector(".work-batch-panel__sub"),
  }));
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
  const layoutId = await getLayoutId(page);
  console.log("layoutId", layoutId);
  const state = await openBestWorkplace(page, layoutId);
  console.log("workplace state", state);

  // overview refresh (safe)
  await shot(page, "20-1-overview.png", []);

  // master tooltip
  const master = await page.$(".work-batch-panel__sub");
  if (master) {
    await master.hover();
    await wait(500);
    await shot(page, "20-3-master-tooltip.png", [
      { selector: ".work-batch-panel__tooltip, .work-batch-panel__sub", label: "Мастер" },
    ]);
  } else {
    console.log("skip 20-3 — нет строки мастера (смена закрыта?)");
  }

  // НАРАБОТКА — ввод количества / валидация без сохранения
  if (await clickText(page, "НАРАБОТКА")) {
    await wait(900);
    await shot(page, "20-4-production-output-dialog.png", [
      { text: "НАРАБОТКА", label: "Наработка" },
    ]);
    const entered = await page.evaluate(() => {
      const b = Array.from(document.querySelectorAll("button, .v-btn")).find((e) =>
        (e.innerText || "").toLowerCase().includes("ввести"),
      );
      if (!b) return false;
      b.click();
      return true;
    });
    if (entered) {
      await wait(500);
      await shot(page, "20-5-quantity-input.png", [
        { selector: ".v-dialog--active, .base-dialog, .production-output-dialog", label: "Количество" },
      ]);
      await clickText(page, "Отмена");
      await wait(300);
      // validation: Завершить без количества
      const finish = await page.evaluate(() => {
        const b = Array.from(document.querySelectorAll("button, .v-btn")).find((e) =>
          (e.innerText || "").toLowerCase().includes("завершить"),
        );
        if (!b || (b.innerText || "").toLowerCase().includes("все")) return false;
        b.click();
        return true;
      });
      if (finish) {
        await wait(600);
        await shot(page, "20-6-validation-error.png", [
          { selector: ".v-dialog--active, .base-dialog, .production-output-dialog", label: "Ошибка" },
        ]);
      } else {
        console.log("skip 20-6 — нет кнопки Завершить у модели");
      }
    } else {
      console.log("skip 20-5/20-6 — нет кнопки Ввести (нет моделей/смены)");
    }
    await esc(page, 2);
  }

  // простой: открыть окно и отменить (не сохранять)
  const downtimeClicked = await page.evaluate(() => {
    const cards = [...document.querySelectorAll(".downtimes-panel__card")];
    for (const card of cards) {
      if (card.querySelector(".downtimes-panel__card-chip")) continue; // auto
      if (card.disabled) continue;
      card.click();
      return (card.innerText || "").slice(0, 40);
    }
    return null;
  });
  console.log("downtime card", downtimeClicked);
  if (downtimeClicked) {
    await wait(1000);
    const dlgText = await page.evaluate(
      () => document.querySelector(".v-dialog--active, .base-dialog")?.innerText || "",
    );
    if (/комментарий/i.test(dlgText)) {
      await shot(page, "20-8-comment-dialog.png", [
        { text: "Комментарий", label: "Комментарий" },
      ]);
    }
    if (/ремонт/i.test(dlgText)) {
      await shot(page, "20-7-repair-dialog.png", [
        { text: "Ремонт", label: "Ремонт" },
      ]);
      // scroll duty block if present
      await page.evaluate(() => {
        const dlg = document.querySelector(".v-dialog--active, .base-dialog");
        if (!dlg) return;
        const target = [...dlg.querySelectorAll("*")].find((n) =>
          /заполняется дежурным|материалы/i.test(n.innerText || ""),
        );
        if (target) target.scrollIntoView({ block: "center" });
      });
      await wait(400);
      if (
        await page.evaluate(() =>
          /заполняется дежурным|материалы/i.test(
            document.querySelector(".v-dialog--active, .base-dialog")?.innerText || "",
          ),
        )
      ) {
        await shot(page, "20-21-repair-duty-block.png", [
          { text: "Ремонт", label: "Дежурный" },
        ]);
      }
    }
    await clickText(page, "ОТМЕНИТЬ");
    await wait(400);
    // confirm close if asked
    await clickText(page, "Подтвердить");
    await clickText(page, "Да");
    await esc(page, 2);
  } else {
    console.log("skip downtime dialogs — нет кликабельных карточек");
  }

  // ПРОЧЕЕ — второй уровень (без фиксации)
  if (await clickText(page, "ПРОЧЕЕ")) {
    await wait(600);
    await shot(page, "20-11-defects-second-level.png", [
      { selector: ".defect-registration-panel", label: "Прочее" },
    ]);
    await clickText(page, "НАЗАД");
  } else {
    console.log("skip 20-11 — нет ПРОЧЕЕ (дефекты не настроены / Нет данных)");
  }

  // автопростой — только если окно уже всплыло / есть кнопка
  if (
    await page.evaluate(() =>
      document.body.innerText.includes("Определение автоматического простоя"),
    )
  ) {
    await shot(page, "20-9-auto-downtime-dialog.png", [
      { text: "автоматического", label: "Автопростой" },
    ]);
    await esc(page, 1);
  } else {
    console.log("skip 20-9 — нет окна автопростоя на стенде");
  }

  await browser.close();
  console.log("done");
}

main().catch((e) => {
  console.error("FATAL", e);
  process.exit(1);
});
