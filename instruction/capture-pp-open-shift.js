/**
 * Открыть смену на Участок FW и снять кадры рабочего места БЕЗ моделей/наработки.
 * Модели пользователь добавит сам позже.
 */
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer-core");

const BASE = process.env.ANDON_URL || "http://localhost:8080";
const USER = process.env.ANDON_USER;
const PASS = process.env.ANDON_PASS;
const AREA_ID = process.env.ANDON_AREA_ID || "123"; // Участок FW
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
        const dialogs = [
          ...document.querySelectorAll(".v-dialog--active, .base-dialog"),
        ];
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

async function waitText(page, text, timeout = 15000) {
  await page.waitForFunction(
    (t) => document.body.innerText.toLowerCase().includes(t.toLowerCase()),
    { timeout },
    text,
  );
}

async function esc(page, n = 1) {
  for (let i = 0; i < n; i++) {
    await page.keyboard.press("Escape");
    await wait(300);
  }
}

async function selectAutocomplete(page, labelText, optionIndex = 0, preferText) {
  const opened = await page.evaluate((label) => {
    const needle = label.toLowerCase();
    const cols = Array.from(document.querySelectorAll(".v-col"));
    for (const col of cols) {
      const titleEl = col.querySelector(".font-weight-bold");
      const title = (titleEl && titleEl.innerText) || "";
      if (!title.toLowerCase().includes(needle)) continue;
      const field = col.querySelector(".v-autocomplete, .v-select");
      if (!field) continue;
      const icon = field.querySelector(
        ".v-input__icon--append .v-icon, .v-input__append-inner",
      );
      const input = field.querySelector("input");
      if (icon) icon.click();
      else if (input) {
        input.click();
        input.focus();
      }
      return title.trim();
    }
    return null;
  }, labelText);
  console.log("autocomplete open", labelText, opened);
  if (!opened) return false;
  await wait(800);
  const picked = await page.evaluate(
    (idx, prefer) => {
      const menus = Array.from(
        document.querySelectorAll(
          ".v-menu__content.menuable__content__active",
        ),
      );
      const menu = menus[menus.length - 1];
      if (!menu) return { ok: false, reason: "no-menu" };
      const items = Array.from(menu.querySelectorAll(".v-list-item")).filter(
        (el) => {
          const r = el.getBoundingClientRect();
          return r.width > 2 && r.height > 2;
        },
      );
      if (!items.length) {
        return { ok: false, reason: "no-items", raw: menu.innerText.slice(0, 120) };
      }
      let item = null;
      if (prefer) {
        item = items.find((el) =>
          (el.innerText || "").toLowerCase().includes(prefer.toLowerCase()),
        );
      }
      if (!item) {
        // skip dummy "не выбрано ..." placeholder rows
        const real = items.filter((el) => {
          const t = (el.innerText || "").replace(/\s+/g, " ").trim().toLowerCase();
          return t && !t.startsWith("не выбрано");
        });
        const pool = real.length ? real : items;
        item = pool[Math.min(idx, pool.length - 1)];
      }
      if (!item) return { ok: false, reason: "no-match" };
      item.click();
      return { ok: true, text: (item.innerText || "").slice(0, 80) };
    },
    optionIndex,
    preferText || null,
  );
  console.log("autocomplete pick", labelText, picked);
  await wait(400);
  return !!(picked && picked.ok);
}

async function fillTextField(page, labelText, value) {
  const ok = await page.evaluate(
    (label, val) => {
      const needle = label.toLowerCase();
      const fields = Array.from(document.querySelectorAll(".v-text-field"));
      for (const field of fields) {
        const ctx = field.innerText || "";
        const parent = field.closest(".v-col") || field;
        const text = (parent.innerText || ctx).toLowerCase();
        if (!text.includes(needle)) continue;
        const input = field.querySelector("input");
        if (!input) continue;
        input.focus();
        input.value = "";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        const setter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          "value",
        ).set;
        setter.call(input, val);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
      }
      return false;
    },
    labelText,
    value,
  );
  console.log("fillText", labelText, ok);
  return ok;
}

async function login(page) {
  await page.goto(BASE + "/login", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("button.login-card__submit", { timeout: 30000 });
  await wait(500);
  const u = "input.login-card__field:not(.login-card__field--password)";
  const p = "input.login-card__field--password, input[type=password]";
  await page.waitForSelector(u, { timeout: 15000 });
  await page.click(u, { clickCount: 3 });
  await page.type(u, USER, { delay: 15 });
  await page.click(p, { clickCount: 3 });
  await page.type(p, PASS, { delay: 15 });
  await page.click("button.login-card__submit");
  try {
    await page.waitForFunction(
      () => !location.pathname.toLowerCase().includes("login"),
      { timeout: 60000 },
    );
  } catch (e) {
    const body = await page.evaluate(() =>
      document.body.innerText.slice(0, 300),
    );
    throw new Error("login failed: " + page.url() + " | " + body);
  }
  await wait(1000);
}

async function openShiftOnFw(page) {
  const ppUrl =
    BASE +
    "/LayoutsList/WorkPlaceList/OperatorWorkPlace/ProductionPanel/" +
    AREA_ID;
  const mrUrl =
    BASE +
    "/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/" +
    AREA_ID;

  await page.goto(ppUrl, { waitUntil: "networkidle2" });
  await wait(1500);

  const before = await page.evaluate(() => ({
    url: location.pathname,
    noShift: document.body.innerText.includes("Нет открытой смены"),
    hasMasterBtn: /отчёт мастера/i.test(document.body.innerText),
    snippet: document.body.innerText.slice(0, 300),
  }));
  console.log("pp before", before);

  if (!before.noShift) {
    console.log("shift already open on production panel — skip create");
    return { alreadyOpen: true };
  }

  // Go to master report directly
  await page.goto(mrUrl, { waitUntil: "networkidle2" });
  await wait(2500);
  console.log("master report url", page.url());

  if (await clickText(page, "показать открытые смены")) {
    await wait(800);
    await shot(page, "23-3-open-shift-window.png", [
      { text: "открыт", label: "Открытые смены" },
    ]);
    await clickText(page, "Закрыть окно");
    await esc(page, 1);
    console.log("shift already open on master report — skip create");
    return { alreadyOpen: true };
  }

  if (!(await clickText(page, "открыть смену"))) {
    const dump = await page.evaluate(() => document.body.innerText.slice(0, 500));
    throw new Error("open shift button not found/disabled: " + dump);
  }
  await waitText(page, "Открытие новой смены", 15000);
  await wait(3500); // getWorkers async
  await shot(page, "23-2-open-shift-dialog.png", [
    { text: "Открытие новой смены", label: "Новая смена" },
  ]);

  if (!(await selectAutocomplete(page, "Мастер", 0))) {
    throw new Error("could not select master");
  }
  if (!(await selectAutocomplete(page, "Оператор", 1))) {
    console.log("operator pick failed, try index 0");
    await selectAutocomplete(page, "Оператор", 0);
  }
  if (!(await selectAutocomplete(page, "Смена", 0, "Смена 1"))) {
    throw new Error("could not select shift number");
  }

  // Fill time + personnel by clicking and typing
  await page.evaluate(() => {
    const findInput = (label) => {
      const col = Array.from(document.querySelectorAll(".v-col")).find((c) =>
        new RegExp(label, "i").test(c.innerText || ""),
      );
      return col && col.querySelector("input");
    };
    const time = findInput("время смены");
    const pers = findInput("персонала");
    if (time) {
      time.focus();
      time.select();
    }
    window.__andonTime = time;
    window.__andonPers = pers;
  });
  const timeHandle = await page.evaluateHandle(() => window.__andonTime);
  const timeEl = timeHandle.asElement();
  if (timeEl) {
    await timeEl.click({ clickCount: 3 });
    await page.keyboard.type("480", { delay: 20 });
  }
  await wait(200);
  await page.evaluate(() => {
    const pers = window.__andonPers;
    if (pers) {
      pers.focus();
      pers.select();
    }
  });
  const persHandle = await page.evaluateHandle(() => window.__andonPers);
  const persEl = persHandle.asElement();
  if (persEl) {
    await persEl.click({ clickCount: 3 });
    await page.keyboard.type("2", { delay: 20 });
  }
  await wait(500);

  // Force-enable check: dump form state
  const formState = await page.evaluate(() => {
    const dlg = document.querySelector(".base-dialog, .v-dialog--active");
    const save = Array.from(document.querySelectorAll(".v-btn")).find((b) =>
      /сохранить/i.test(b.innerText || ""),
    );
    return {
      dialog: (dlg && dlg.innerText.slice(0, 400)) || "",
      saveDisabled: !!(save && save.disabled),
    };
  });
  console.log("formState", formState);

  // Click save even if our helper skips disabled — try remove disabled via click on enabled
  let saved = await clickText(page, "сохранить");
  if (!saved) {
    saved = await page.evaluate(() => {
      const save = Array.from(document.querySelectorAll(".v-btn")).find((b) =>
        /сохранить/i.test(b.innerText || ""),
      );
      if (!save) return false;
      if (save.disabled) return "disabled";
      save.click();
      return true;
    });
    console.log("save retry", saved);
  }
  if (saved !== true) {
    throw new Error("save shift failed: " + saved);
  }
  await wait(2000);

  // previous models dialog?
  if (
    await page.evaluate(() =>
      document.body.innerText.includes("Список моделей из предыдущей смены"),
    )
  ) {
    console.log("prev models dialog — close without transfer");
    await clickText(page, "Закрыть");
    await wait(800);
  }

  await wait(1500);
  console.log("after open url", page.url());
  return { alreadyOpen: false };
}

async function backToProductionPanel(page) {
  const ppUrl =
    BASE +
    "/LayoutsList/WorkPlaceList/OperatorWorkPlace/ProductionPanel/" +
    AREA_ID;
  await page.goto(ppUrl, { waitUntil: "networkidle2" });
  await wait(2000);
}

async function capturePpWithoutModels(page) {
  await shot(page, "20-1-overview.png", []);

  const master = await page.$(".work-batch-panel__sub");
  if (master) {
    await master.hover();
    await wait(500);
    await shot(page, "20-3-master-tooltip.png", [
      {
        selector: ".work-batch-panel__tooltip, .work-batch-panel__sub",
        label: "Мастер",
      },
    ]);
  } else {
    console.log("skip 20-3 — нет мастера");
  }

  await shot(page, "20-19-downtimes-section.png", [
    { selector: ".downtimes-panel", label: "Простои" },
  ]);
  await shot(page, "20-22-defects-section.png", [
    { selector: ".defect-registration-panel", label: "Брак" },
  ]);
  await shot(page, "20-17-undo-last.png", [
    {
      selector: ".production-panel__cancel-last, button",
      label: "Отменить последнее",
    },
  ]);

  // Prefer non-active downtime card (no timer), open dialog, cancel
  const cardInfo = await page.evaluate(() => {
    const cards = [...document.querySelectorAll(".downtimes-panel__card")];
    for (const card of cards) {
      if (card.disabled) continue;
      if (card.querySelector(".downtimes-panel__card-chip")) continue;
      const hasTimer = !!card.querySelector(".downtimes-panel__card-timer");
      if (hasTimer) continue;
      const title = (card.innerText || "").split("\n")[0];
      card.click();
      return { title, hasTimer: false };
    }
    // fallback: any non-auto card
    for (const card of cards) {
      if (card.disabled) continue;
      if (card.querySelector(".downtimes-panel__card-chip")) continue;
      const title = (card.innerText || "").split("\n")[0];
      card.click();
      return { title, hasTimer: true };
    }
    return null;
  });
  console.log("downtime click", cardInfo);
  if (cardInfo && !cardInfo.hasTimer) {
    await wait(1000);
    const dlg = await page.evaluate(
      () =>
        document.querySelector(".v-dialog--active, .base-dialog")?.innerText ||
        "",
    );
    if (/комментарий/i.test(dlg)) {
      await shot(page, "20-8-comment-dialog.png", [
        { text: "Комментарий", label: "Комментарий" },
      ]);
    }
    if (/ремонт/i.test(dlg)) {
      await shot(page, "20-7-repair-dialog.png", [
        { text: "Ремонт", label: "Ремонт" },
      ]);
      await page.evaluate(() => {
        const dlg = document.querySelector(".v-dialog--active, .base-dialog");
        if (!dlg) return;
        const target = [...dlg.querySelectorAll("*")].find((n) =>
          /заполняется дежурным|материалы/i.test(n.innerText || ""),
        );
        if (target) target.scrollIntoView({ block: "center" });
      });
      await wait(400);
      if (/заполняется дежурным|материалы/i.test(dlg)) {
        await shot(page, "20-21-repair-duty-block.png", [
          { text: "Ремонт", label: "Дежурный" },
        ]);
      }
    }
    await clickText(page, "ОТМЕНИТЬ");
    await wait(400);
    await clickText(page, "Подтвердить");
    await clickText(page, "Да");
    await esc(page, 2);
  } else if (cardInfo && cardInfo.hasTimer) {
    console.log("clicked active downtime — trying to cancel without save");
    await wait(500);
    await clickText(page, "ОТМЕНИТЬ");
    await clickText(page, "Да");
    await esc(page, 2);
  }

  // Try аварийный specifically for repair dialog
  const emergency = await page.evaluate(() => {
    const cards = [...document.querySelectorAll(".downtimes-panel__card")];
    const card = cards.find((c) =>
      /аварийн/i.test(c.innerText || ""),
    );
    if (!card || card.disabled) return false;
    if (card.querySelector(".downtimes-panel__card-timer")) return "active";
    card.click();
    return true;
  });
  console.log("emergency", emergency);
  if (emergency === true) {
    await wait(1000);
    const dlg = await page.evaluate(
      () =>
        document.querySelector(".v-dialog--active, .base-dialog")?.innerText ||
        "",
    );
    if (/ремонт/i.test(dlg)) {
      await shot(page, "20-7-repair-dialog.png", [
        { text: "Ремонт", label: "Ремонт" },
      ]);
      await page.evaluate(() => {
        const dlg = document.querySelector(".v-dialog--active, .base-dialog");
        const target = [...(dlg ? dlg.querySelectorAll("*") : [])].find((n) =>
          /заполняется дежурным/i.test(n.innerText || ""),
        );
        if (target) target.scrollIntoView({ block: "center" });
      });
      await wait(400);
      await shot(page, "20-21-repair-duty-block.png", [
        { text: "Ремонт", label: "Дежурный" },
      ]);
    } else if (/комментарий/i.test(dlg)) {
      await shot(page, "20-8-comment-dialog.png", [
        { text: "Комментарий", label: "Комментарий" },
      ]);
    }
    await clickText(page, "ОТМЕНИТЬ");
    await wait(300);
    await clickText(page, "Подтвердить");
    await clickText(page, "Да");
    await esc(page, 2);
  }

  if (await clickText(page, "ПРОЧЕЕ")) {
    await wait(600);
    await shot(page, "20-11-defects-second-level.png", [
      { selector: ".defect-registration-panel", label: "Прочее" },
    ]);
    await clickText(page, "НАЗАД");
  } else {
    console.log("skip 20-11 — нет ПРОЧЕЕ");
  }

  if (await clickText(page, "МАССОВЫЙ ДЕФЕКТ")) {
    await wait(600);
    await shot(page, "20-12-mass-defect-dialog.png", [
      { text: "Массовый", label: "Массовый дефект" },
    ]);
    await clickText(page, "ОТМЕНА");
    await esc(page, 1);
  }

  if (await clickText(page, "ИНФОРМАЦИЯ О НАРАБОТКЕ")) {
    await wait(600);
    await shot(page, "20-2-model-list-dialog.png", [
      { text: "Список", label: "Список моделей" },
    ]);
    await esc(page, 1);
  }

  console.log(
    "SKIP (user will add later): 20-5,20-6,20-13,20-14,20-15,20-16,20-18",
  );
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
  const openResult = await openShiftOnFw(page);
  console.log("openResult", openResult);
  await backToProductionPanel(page);
  const state = await page.evaluate(() => ({
    noShift: document.body.innerText.includes("Нет открытой смены"),
    hasMaster: !!document.querySelector(".work-batch-panel__sub"),
    url: location.pathname,
  }));
  console.log("pp state", state);
  await capturePpWithoutModels(page);
  await browser.close();
  console.log("done");
}

main().catch((e) => {
  console.error("FATAL", e);
  process.exit(1);
});
