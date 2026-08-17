/**
 * Полный пересъём ProductionPanel для area 125.
 * Перед каждым кадром ждём исчезновения прелоадеров.
 *
 * Пропуск аварийного простоя (окно «Ремонт») — по запросу.
 *
 *   ANDON_USER=… ANDON_PASS=… node instruction/capture-pp-125.js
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

async function clearOverlay(page) {
  await page.evaluate(() =>
    document.getElementById("andon-guide-overlay")?.remove(),
  );
}

async function shot(page, name, marks) {
  await hideDevOverlay(page);
  await waitReady(page);
  if (marks && marks.length) await overlay(page, marks);
  await wait(200);
  await page.screenshot({
    path: path.join(OUT, name),
    fullPage: false,
  });
  console.log("saved", name);
  await clearOverlay(page);
}

/** Ждём, пока пропадут прелоадеры и появятся данные панели. */
async function waitReady(page, timeout = 60000) {
  await hideDevOverlay(page);
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const state = await page.evaluate(() => {
      const text = document.body.innerText || "";
      const loading =
        text.includes("Загрузка простоев") ||
        text.includes("Загрузка дефектов") ||
        text.includes("Загрузка данных") ||
        (text.includes("УЧАСТОК / СМЕНА") && text.includes("Загрузка..."));
      return {
        loading,
        ready:
          text.includes("УЧАСТОК / СМЕНА") &&
          text.includes("ПРОСТОИ") &&
          text.includes("БРАК") &&
          !loading,
      };
    });
    if (state.ready) {
      await wait(1200);
      return;
    }
    await wait(500);
  }
  console.log("waitReady: timeout, снимаем как есть");
  await wait(1500);
}

async function clickText(page, text) {
  const ok = await page.evaluate((t) => {
    const needle = t.replace(/\s+/g, " ").toLowerCase();
    const el = Array.from(
      document.querySelectorAll(
        ".v-btn, button, .pp-button, a, .add-button, .production-output-action-btn",
      ),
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

async function openPanel(page) {
  await page.goto(PANEL, { waitUntil: "domcontentloaded" });
  await waitReady(page);
  console.log("panel ready", page.url());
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
  await openPanel(page);

  // --- общий вид ---
  await shot(page, "20-1-overview.png", []);

  // подсказка мастера
  const master = await page.$(".work-batch-panel__sub");
  if (master) {
    await master.click();
    await wait(500);
    await shot(page, "20-3-master-tooltip.png", [
      {
        selector: ".work-batch-panel__tooltip, .work-batch-panel__sub",
        label: "Мастер",
      },
    ]);
  } else {
    console.log("skip 20-3");
  }

  // информация о наработке
  if (await clickText(page, "ИНФОРМАЦИЯ О НАРАБОТКЕ")) {
    await wait(1200);
    await waitReady(page);
    await shot(page, "20-2-model-list-dialog.png", [
      { text: "Список", label: "Список моделей" },
    ]);
    await esc(page, 2);
    await wait(400);
  }

  // секции без диалогов
  await page.evaluate(() => {
    const d = document.querySelector(".downtimes-panel, [class*='downtime']");
    if (d) d.scrollIntoView({ block: "center" });
  });
  await wait(400);
  await shot(page, "20-19-downtimes-section.png", [
    { selector: ".downtimes-panel", label: "Простои" },
  ]);

  await page.evaluate(() => {
    const el = [...document.querySelectorAll("*")].find(
      (n) =>
        n.children.length &&
        (n.innerText || "").includes("ОТМЕНИТЬ ПОСЛЕДНЕЕ") &&
        n.innerText.length < 200,
    );
    if (el) el.scrollIntoView({ block: "center" });
  });
  await wait(300);
  await shot(page, "20-17-undo-last.png", [
    {
      selector: "button, .v-btn, .pp-button",
      label: "Отменить последнее",
    },
  ]);
  // refine undo highlight via text
  await page.evaluate(() => {
    document.getElementById("andon-guide-overlay")?.remove();
  });
  await overlay(page, []);
  await clearOverlay(page);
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
    const lab = document.createElement("div");
    lab.textContent = "Отменить последнее";
    lab.setAttribute(
      "style",
      `position:absolute;left:${r.left}px;top:${r.top - 28}px;background:#e53935;color:#fff;font:700 13px/1.2 'Segoe UI',Arial;padding:4px 8px;border-radius:4px`,
    );
    root.appendChild(lab);
  });
  await wait(150);
  await page.screenshot({
    path: path.join(OUT, "20-17-undo-last.png"),
    fullPage: false,
  });
  console.log("saved 20-17-undo-last.png (refined)");
  await clearOverlay(page);

  await page.evaluate(() => {
    const h = [...document.querySelectorAll("*")].find(
      (n) => (n.innerText || "").trim() === "БРАК",
    );
    if (h) h.scrollIntoView({ block: "start" });
  });
  await wait(500);
  await shot(page, "20-22-defects-section.png", [
    {
      selector: ".defect-registration-panel",
      label: "Брак / доработка",
    },
  ]);

  // НАРАБОТКА
  if (await clickText(page, "НАРАБОТКА")) {
    await wait(1500);
    await waitReady(page);
    await shot(page, "20-4-production-output-dialog.png", [
      { text: "НАРАБОТКА", label: "Наработка" },
    ]);
    await shot(page, "20-13-start-model.png", [
      {
        selector: ".production-output-action-btn--green, button",
        label: "Начать",
      },
    ]);
    // highlight first green Начать
    await clearOverlay(page);
    await page.evaluate(() => {
      const b = Array.from(document.querySelectorAll("button, .v-btn")).find(
        (e) => (e.innerText || "").trim() === "Начать",
      );
      if (!b) return;
      const root = document.createElement("div");
      root.id = "andon-guide-overlay";
      root.setAttribute(
        "style",
        "position:fixed;inset:0;pointer-events:none;z-index:2147483647",
      );
      document.body.appendChild(root);
      const r = b.getBoundingClientRect();
      const box = document.createElement("div");
      box.setAttribute(
        "style",
        `position:absolute;left:${r.left - 4}px;top:${r.top - 4}px;width:${r.width + 8}px;height:${r.height + 8}px;border:3px solid #e53935;border-radius:8px`,
      );
      root.appendChild(box);
      const lab = document.createElement("div");
      lab.textContent = "Начать";
      lab.setAttribute(
        "style",
        `position:absolute;left:${r.left}px;top:${r.top - 28}px;background:#e53935;color:#fff;font:700 13px/1.2 'Segoe UI',Arial;padding:4px 8px;border-radius:4px`,
      );
      root.appendChild(lab);
    });
    await page.screenshot({
      path: path.join(OUT, "20-13-start-model.png"),
      fullPage: false,
    });
    console.log("saved 20-13-start-model.png (refined)");
    await clearOverlay(page);

    // Начать первую → Активно
    const started = await page.evaluate(() => {
      const b = Array.from(document.querySelectorAll("button, .v-btn")).find(
        (e) => (e.innerText || "").trim() === "Начать",
      );
      if (!b) return false;
      b.click();
      return true;
    });
    console.log("started model", started);
    await wait(2000);

    // Начать вторую → первая на паузу
    const started2 = await page.evaluate(() => {
      const b = Array.from(document.querySelectorAll("button, .v-btn")).find(
        (e) => (e.innerText || "").trim() === "Начать",
      );
      if (!b) return false;
      b.click();
      return true;
    });
    console.log("started second", started2);
    await wait(2000);
    await shot(page, "20-14-model-paused.png", [
      { text: "НАРАБОТКА", label: "Пауза" },
    ]);
    await shot(page, "20-15-resume-model.png", []);
    await page.evaluate(() => {
      const b = Array.from(document.querySelectorAll("button, .v-btn")).find(
        (e) => (e.innerText || "").includes("Возобновить"),
      );
      if (!b) return;
      const root = document.createElement("div");
      root.id = "andon-guide-overlay";
      root.setAttribute(
        "style",
        "position:fixed;inset:0;pointer-events:none;z-index:2147483647",
      );
      document.body.appendChild(root);
      const r = b.getBoundingClientRect();
      const box = document.createElement("div");
      box.setAttribute(
        "style",
        `position:absolute;left:${r.left - 4}px;top:${r.top - 4}px;width:${r.width + 8}px;height:${r.height + 8}px;border:3px solid #e53935;border-radius:8px`,
      );
      root.appendChild(box);
      const lab = document.createElement("div");
      lab.textContent = "Возобновить";
      lab.setAttribute(
        "style",
        `position:absolute;left:${r.left}px;top:${r.top - 28}px;background:#e53935;color:#fff;font:700 13px/1.2 'Segoe UI',Arial;padding:4px 8px;border-radius:4px`,
      );
      root.appendChild(lab);
    });
    await page.screenshot({
      path: path.join(OUT, "20-15-resume-model.png"),
      fullPage: false,
    });
    console.log("saved 20-15-resume-model.png (refined)");
    await clearOverlay(page);

    // Ввести количество → отмена
    const entered = await page.evaluate(() => {
      const b = Array.from(document.querySelectorAll("button, .v-btn")).find(
        (e) => (e.innerText || "").includes("Ввести"),
      );
      if (!b) return false;
      b.click();
      return true;
    });
    if (entered) {
      await wait(800);
      await shot(page, "20-5-quantity-input.png", [
        { text: "НАРАБОТКА", label: "Количество" },
      ]);
      await clickText(page, "Отмена");
      await wait(500);
    }

    // Завершить без количества → валидация (не путать с «ЗАВЕРШИТЬ СМЕНУ»)
    const finish = await page.evaluate(() => {
      const b = Array.from(document.querySelectorAll("button, .v-btn")).find(
        (e) => {
          const t = (e.innerText || "").replace(/\s+/g, " ").trim().toLowerCase();
          return (
            t === "завершить" ||
            (t.includes("завершить") &&
              !t.includes("все") &&
              !t.includes("смен"))
          );
        },
      );
      if (!b) return false;
      b.click();
      return true;
    });
    if (finish) {
      await wait(800);
      await shot(page, "20-6-validation-error.png", [
        { text: "НАРАБОТКА", label: "Ошибка" },
      ]);
    }

    // ввести количество и завершить одну модель для 20-18
    const filled = await page.evaluate(() => {
      const enter = Array.from(document.querySelectorAll("button, .v-btn")).find(
        (e) => (e.innerText || "").includes("Ввести"),
      );
      if (!enter) return false;
      enter.click();
      return true;
    });
    if (filled) {
      await wait(600);
      await page.evaluate(() => {
        const inputs = [
          ...document.querySelectorAll(
            ".v-dialog--active input, .base-dialog input, input",
          ),
        ];
        const input = inputs.find((i) => i.offsetParent !== null) || inputs[0];
        if (input) {
          input.focus();
          input.value = "1";
          input.dispatchEvent(new Event("input", { bubbles: true }));
          input.dispatchEvent(new Event("change", { bubbles: true }));
        }
      });
      await wait(300);
      await clickText(page, "Сохранить");
      await wait(800);
      await page.evaluate(() => {
        const b = Array.from(document.querySelectorAll("button, .v-btn")).find(
          (e) => {
            const t = (e.innerText || "")
              .replace(/\s+/g, " ")
              .trim()
              .toLowerCase();
            return (
              t === "завершить" ||
              (t.includes("завершить") &&
                !t.includes("все") &&
                !t.includes("смен"))
            );
          },
        );
        if (b) b.click();
      });
      await wait(1500);
      await shot(page, "20-18-finish-model.png", [
        { text: "НАРАБОТКА", label: "Завершена" },
      ]);
    }

    await esc(page, 2);
    await wait(600);
  }

  // если сессия слетела — войти снова
  if ((page.url() || "").toLowerCase().includes("login")) {
    console.log("re-login after shift end");
    await login(page);
  }
  await openPanel(page);

  // обычный простой — комментарий (не аварийный: не «Аварийный»)
  const dt = await page.evaluate(() => {
    const cards = [...document.querySelectorAll(".downtimes-panel__card")];
    for (const card of cards) {
      const t = (card.innerText || "").toLowerCase();
      if (card.querySelector(".downtimes-panel__card-chip")) continue;
      if (/аварийн/.test(t)) continue;
      if (card.disabled) continue;
      card.click();
      return card.innerText.slice(0, 40);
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
      ]);
      // сохранить чтобы показать активную карточку, потом выключить
      await page.evaluate(() => {
        const ta = document.querySelector(
          ".v-dialog--active textarea, .base-dialog textarea, textarea",
        );
        if (ta) {
          ta.value = "тест инструкции";
          ta.dispatchEvent(new Event("input", { bubbles: true }));
        }
      });
      await clickText(page, "СОХРАНИТЬ");
      await wait(1500);
      await waitReady(page);
      await shot(page, "20-10-active-downtime-card.png", [
        { selector: ".downtimes-panel__card", label: "Активный" },
      ]);
      // выключить повторным кликом
      await page.evaluate(() => {
        const active = [...document.querySelectorAll(".downtimes-panel__card")].find(
          (c) => c.querySelector(".downtimes-panel__card-timer"),
        );
        if (active) active.click();
      });
      await wait(1000);
    } else if (/ремонт/i.test(kind)) {
      console.log("got repair unexpectedly — closing");
      await clickText(page, "ОТМЕНИТЬ");
      await clickText(page, "Да");
      await esc(page, 2);
    }
  }

  // ПРОЧЕЕ
  await page.evaluate(() => {
    const h = [...document.querySelectorAll("*")].find(
      (n) => (n.innerText || "").trim() === "БРАК",
    );
    if (h) h.scrollIntoView({ block: "start" });
  });
  await wait(400);
  if (await clickText(page, "ПРОЧЕЕ")) {
    await wait(1000);
    await shot(page, "20-11-defects-second-level.png", [
      { selector: ".defect-registration-panel", label: "Прочее" },
    ]);
    await clickText(page, "НАЗАД");
    await wait(500);
  }

  // один дефект
  const defected = await page.evaluate(() => {
    const cards = [
      ...document.querySelectorAll(
        ".defect-registration-panel button, .defect-registration-panel .v-btn, .defect-card, [class*='defect'] button",
      ),
    ];
    const card = cards.find((c) => {
      const t = (c.innerText || "").trim();
      return (
        t &&
        !/массовый|прочее|назад|отмен/i.test(t) &&
        t.length < 80
      );
    });
    if (!card) return null;
    card.click();
    return card.innerText.slice(0, 40);
  });
  console.log("defect click", defected);
  if (defected) {
    await wait(1500);
    await shot(page, "20-16-defect-registered.png", [
      { selector: ".defect-registration-panel", label: "Зафиксирован" },
    ]);
  }

  // массовый дефект — открыть и закрыть
  if (await clickText(page, "МАССОВЫЙ ДЕФЕКТ")) {
    await wait(1000);
    await shot(page, "20-12-mass-defect-dialog.png", [
      { text: "Массовый дефект", label: "Массовый дефект" },
    ]);
    await clickText(page, "ОТМЕНА");
    await esc(page, 1);
  }

  // автопростой — только если есть
  if (
    await page.evaluate(() =>
      document.body.innerText.includes("Определение автоматического простоя"),
    )
  ) {
    await shot(page, "20-9-auto-downtime-dialog.png", [
      { text: "автоматического", label: "Автопростой" },
    ]);
  } else {
    console.log("skip 20-9 — нет автопростоя");
  }

  // аварийный — пропускаем
  console.log("skip 20-7 / 20-21 — аварийный не снимаем");

  await browser.close();
  console.log("done area", AREA);
}

main().catch((e) => {
  console.error("FATAL", e);
  process.exit(1);
});
