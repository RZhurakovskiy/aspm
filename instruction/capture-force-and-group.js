/**
 * Скрины: принудительное добавление точки (аудит) + запасной захват 19-2.
 *
 *   ANDON_USER=… ANDON_PASS=… node instruction/capture-force-and-group.js
 *
 * Не нажимает «Добавить» на принудительном размещении - только клик по схеме и снимок,
 * затем «Отмена».
 */
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer-core");

const BASE = process.env.ANDON_URL || "http://localhost:8080";
const USER = process.env.ANDON_USER;
const PASS = process.env.ANDON_PASS;
const OUT = path.join(__dirname, "md", "screenshots");
const CHROME = [
  process.env.PUPPETEER_EXECUTABLE_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => p && fs.existsSync(p));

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

async function shot(page, name) {
  await hideDev(page);
  const dest = path.join(OUT, name);
  await page.screenshot({ path: dest, fullPage: false });
  console.log("✓", name);
}

async function firstGroupId(page) {
  await page.goto(BASE + "/LayoutsGroup/", { waitUntil: "networkidle2" });
  await wait(1200);
  return page.evaluate(() => {
    const walk = (vm) => {
      if (!vm) return null;
      const list =
        vm.parent_layouts ||
        vm.layouts_group_list ||
        vm.layoutsGroup ||
        (vm.$data &&
          (vm.$data.parent_layouts ||
            vm.$data.layouts_group_list ||
            vm.$data.group_list));
      if (Array.isArray(list) && list[0] && list[0].id != null) {
        return String(list[0].id);
      }
      for (const kid of vm.$children || []) {
        const found = walk(kid);
        if (found) return found;
      }
      return null;
    };
    const root = document.querySelector("#app");
    return walk(root && root.__vue__);
  });
}

async function clickText(page, text) {
  return page.evaluate((needle) => {
    const nodes = Array.from(
      document.querySelectorAll("button, a, span, div, li, label"),
    );
    const el = nodes.find(
      (n) => n.textContent && n.textContent.trim() === needle,
    );
    if (!el) return false;
    el.click();
    return true;
  }, text);
}

async function main() {
  if (!USER || !PASS) throw new Error("ANDON_USER / ANDON_PASS");
  if (!CHROME) throw new Error("Chrome/Edge not found");
  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

  const browser = await puppeteer.launch({
    headless: true,
    executablePath: CHROME,
    defaultViewport: { width: 1440, height: 900 },
  });
  const page = await browser.newPage();
  await login(page);

  const groupId = await firstGroupId(page);
  console.log("groupId=", groupId);
  if (!groupId) {
    await browser.close();
    throw new Error("Не найден id группы табло");
  }

  // --- 19-2: окно с раскрытым списком ---
  await page.goto(BASE + "/LayoutsGroup/LayoutsGroupToList/" + groupId, {
    waitUntil: "networkidle2",
  });
  await wait(1000);
  if (await clickText(page, "Добавить лейаут")) {
    await wait(600);
    // открыть autocomplete
    const opened = await page.evaluate(() => {
      const input = document.querySelector(
        ".v-dialog--active .v-autocomplete input, .v-dialog .v-autocomplete input, .modal-content .v-autocomplete input",
      );
      if (!input) return false;
      input.click();
      input.focus();
      return true;
    });
    if (opened) {
      await wait(400);
      await page.keyboard.press("ArrowDown");
      await wait(500);
    }
    await shot(page, "19-2-add-layout-to-group.png");
    await page.keyboard.press("Escape");
    await wait(300);
    await clickText(page, "Отмена");
    await wait(300);
  } else {
    console.warn("кнопка «Добавить лейаут» не найдена");
  }

  // --- 18-4: принудительное добавление ---
  await page.goto(BASE + "/LayoutsGroup/ControlPointAudit/" + groupId, {
    waitUntil: "networkidle2",
  });
  await wait(1200);

  // фильтр «Отклонена»
  if (await clickText(page, "Все статусы")) {
    await wait(300);
    await clickText(page, "Отклонена");
    await wait(800);
  }

  const hasForce = await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll("button")).find((b) =>
      /Принудительно добавить/.test(b.textContent || ""),
    );
    return !!btn;
  });

  if (!hasForce) {
    console.warn(
      "Нет отклонённых заявок с кнопкой «Принудительно добавить» - 18-4 не снят",
    );
  } else {
    await shot(page, "18-4a-force-button.png");
    await clickText(page, "Принудительно добавить");
    await wait(1500);
    // клик по схеме, чтобы появился маркер
    const clicked = await page.evaluate(() => {
      const img = document.querySelector(
        ".force-confirm-image, .force-confirm-image-wrapper img",
      );
      if (!img) return false;
      const rect = img.getBoundingClientRect();
      const x = rect.left + rect.width * 0.45;
      const y = rect.top + rect.height * 0.45;
      img.dispatchEvent(
        new MouseEvent("click", {
          bubbles: true,
          clientX: x,
          clientY: y,
          view: window,
        }),
      );
      return true;
    });
    if (!clicked) {
      console.warn("картинка схемы не найдена");
    }
    await wait(400);
    await shot(page, "18-4-force-confirm.png");
    // закрыть без сохранения
    await clickText(page, "Отмена");
    await wait(400);
  }

  await browser.close();
  console.log("готово");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
