/**
 * Досъёмка 25-3 / 25-4: редактирование и подтверждение удаления модели.
 * Окно удаления только открываем и жмём ОТМЕНА — модель не удаляем.
 *
 *   ANDON_USER=… ANDON_PASS=… node instruction/capture-shift-model-dialogs.js
 */
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer-core");

const BASE = process.env.ANDON_URL || "http://localhost:8080";
const USER = process.env.ANDON_USER;
const PASS = process.env.ANDON_PASS;
const SHIFT_ID = process.env.ANDON_SHIFT_ID || "8785";
const SHIFT =
  BASE +
  `/LayoutsList/WorkPlaceList/OperatorWorkPlace/MasterReport/ShiftInterface/${SHIFT_ID}`;
const OUT = path.join(__dirname, "md", "screenshots");
const CHROME = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => fs.existsSync(p));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function overlayDialog(page) {
  await page.evaluate(() => {
    document.getElementById("andon-guide-overlay")?.remove();
    const d = document.querySelector(".v-dialog--active, .base-dialog");
    if (!d) return;
    const r = d.getBoundingClientRect();
    const root = document.createElement("div");
    root.id = "andon-guide-overlay";
    root.setAttribute(
      "style",
      "position:fixed;inset:0;pointer-events:none;z-index:2147483647",
    );
    const box = document.createElement("div");
    box.setAttribute(
      "style",
      `position:absolute;left:${r.left - 5}px;top:${r.top - 5}px;width:${r.width + 10}px;height:${r.height + 10}px;border:3px solid #e53935;border-radius:8px`,
    );
    root.appendChild(box);
    document.body.appendChild(root);
  });
}

async function clearOverlay(page) {
  await page.evaluate(() =>
    document.getElementById("andon-guide-overlay")?.remove(),
  );
}

async function clickOtmena(page) {
  await page.evaluate(() => {
    const b = [...document.querySelectorAll(".v-dialog--active .v-btn")].find(
      (e) => (e.innerText || "").includes("ОТМЕНА"),
    );
    if (b) b.click();
  });
  await wait(500);
  await page.keyboard.press("Escape");
  await wait(500);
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

  await page.goto(BASE + "/login", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("button.login-card__submit");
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

  await page.goto(SHIFT, { waitUntil: "domcontentloaded" });
  for (let i = 0; i < 50; i++) {
    const ready = await page.evaluate(() => {
      const t = document.body.innerText || "";
      return (
        !t.includes("Загрузка данных") &&
        (t.includes("Продукция") || t.includes("Парт номер"))
      );
    });
    if (ready) break;
    await wait(400);
  }
  await wait(2000);

  const info = await page.evaluate(() => {
    const html = document.body.innerHTML;
    return {
      hasClass: html.includes("snapshot-model-action-buttons"),
      hasSquare: html.includes("square-edit"),
      hasDelete: html.includes("delete-outline"),
      vBtnsInTable: document.querySelectorAll("table .v-btn").length,
      bg: [...document.querySelectorAll("table .v-image__image")]
        .slice(0, 8)
        .map((el) => el.style.backgroundImage),
    };
  });
  console.log("probe", JSON.stringify(info, null, 2));

  // 25-3: первая кнопка в таблице (редактирование)
  const editClick = await page.evaluate(() => {
    const byClass = document.querySelector(
      ".snapshot-model-action-buttons .v-btn",
    );
    if (byClass) {
      byClass.click();
      return "class";
    }
    const btns = [...document.querySelectorAll("table .v-btn")];
    if (!btns.length) return false;
    // предпочитаем кнопку с square-edit в background
    const edit =
      btns.find((b) => {
        const img = b.querySelector(".v-image__image");
        const bg = (img && img.style.backgroundImage) || "";
        return /square-edit|edit/i.test(bg);
      }) || btns[0];
    edit.click();
    return "btn";
  });
  console.log("editClick", editClick);
  await wait(2500);
  let dlg = await page.evaluate(() => {
    const d = document.querySelector(".v-dialog--active, .base-dialog");
    return d ? (d.innerText || "").slice(0, 400) : null;
  });
  console.log("editDlg", dlg && dlg.slice(0, 120));
  if (dlg && /модел|редакт/i.test(dlg)) {
    await overlayDialog(page);
    await page.screenshot({
      path: path.join(OUT, "25-3-edit-model-dialog.png"),
    });
    console.log("saved 25-3-edit-model-dialog.png");
    await clearOverlay(page);
    await clickOtmena(page);
  } else {
    console.log("skip 25-3");
    await page.keyboard.press("Escape");
  }

  // 25-4: иконки в base64 — у каждой модели порядок: edit, delete, tech-list
  const delClick = await page.evaluate(() => {
    const btns = [...document.querySelectorAll("table .v-btn")];
    if (btns.length < 2) return false;
    // вторая кнопка первой модели = удаление
    btns[1].click();
    return btns.length;
  });
  console.log("delClick", delClick);
  await wait(1500);
  dlg = await page.evaluate(() => {
    const d = document.querySelector(".v-dialog--active, .base-dialog");
    return d ? (d.innerText || "").slice(0, 400) : null;
  });
  console.log("delDlg", dlg && dlg.slice(0, 120));
  if (dlg && /удал/i.test(dlg)) {
    await overlayDialog(page);
    await page.screenshot({
      path: path.join(OUT, "25-4-delete-model-dialog.png"),
    });
    console.log("saved 25-4-delete-model-dialog.png");
    await clearOverlay(page);
    await clickOtmena(page);
  } else {
    console.log("skip 25-4");
  }

  await browser.close();
  console.log("done");
}

main().catch((e) => {
  console.error("FATAL", e);
  process.exit(1);
});
