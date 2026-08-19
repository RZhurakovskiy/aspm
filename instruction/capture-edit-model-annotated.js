/**
 * Пересъёмка 25-3: окно «Редактирование модели» с подписями и стрелками
 * у «Добавить простой» и «Добавить дефект».
 *
 *   ANDON_USER=… ANDON_PASS=… node instruction/capture-edit-model-annotated.js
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
const OUT = path.join(__dirname, "md", "screenshots", "25-3-edit-model-dialog.png");
const CHROME = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => fs.existsSync(p));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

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
  page.setDefaultTimeout(45000);
  await login(page);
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
  await wait(1500);

  const opened = await page.evaluate(() => {
    const btns = [...document.querySelectorAll("table .v-btn")];
    if (!btns.length) return false;
    btns[0].click();
    return true;
  });
  if (!opened) throw new Error("не открылось редактирование модели");
  await wait(2500);

  await page.evaluate(() => {
    document.getElementById("andon-guide-overlay")?.remove();
    document
      .querySelectorAll("iframe#webpack-dev-server-client-overlay")
      .forEach((n) => n.remove());

    const dialog = document.querySelector(".v-dialog--active, .base-dialog");
    if (!dialog) return;

    const findBtn = (needle) =>
      [...dialog.querySelectorAll(".v-btn, button")].find((b) =>
        (b.innerText || "")
          .replace(/\s+/g, " ")
          .toLowerCase()
          .includes(needle.toLowerCase()),
      );

    const marks = [
      {
        el: findBtn("добавить простой"),
        label: "Ручная запись простоя в модель",
        side: "left",
      },
      {
        el: findBtn("добавить дефект"),
        label: "Ручная запись дефекта в модель",
        side: "left",
      },
    ].filter((m) => m.el);

    const root = document.createElement("div");
    root.id = "andon-guide-overlay";
    root.setAttribute(
      "style",
      "position:fixed;inset:0;pointer-events:none;z-index:2147483647",
    );
    document.body.appendChild(root);

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute(
      "style",
      "position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible",
    );
    svg.setAttribute("width", String(window.innerWidth));
    svg.setAttribute("height", String(window.innerHeight));
    const defs = document.createElementNS(svgNS, "defs");
    const marker = document.createElementNS(svgNS, "marker");
    marker.setAttribute("id", "andon-arrow");
    marker.setAttribute("markerWidth", "10");
    marker.setAttribute("markerHeight", "10");
    marker.setAttribute("refX", "8");
    marker.setAttribute("refY", "3");
    marker.setAttribute("orient", "auto");
    const tip = document.createElementNS(svgNS, "path");
    tip.setAttribute("d", "M0,0 L8,3 L0,6 Z");
    tip.setAttribute("fill", "#e53935");
    marker.appendChild(tip);
    defs.appendChild(marker);
    svg.appendChild(defs);
    root.appendChild(svg);

    marks.forEach((mark, idx) => {
      const r = mark.el.getBoundingClientRect();
      if (r.width < 2) return;

      const box = document.createElement("div");
      box.setAttribute(
        "style",
        `position:absolute;left:${r.left - 4}px;top:${r.top - 4}px;width:${r.width + 8}px;height:${r.height + 8}px;border:3px solid #e53935;border-radius:8px`,
      );
      root.appendChild(box);

      const lab = document.createElement("div");
      lab.textContent = mark.label;
      const labW = 280;
      const labH = 36;
      // подписи слева от кнопок, с вертикальным сдвигом чтобы не наезжали
      const labLeft = Math.max(12, r.left - labW - 70);
      const labTop = r.top + r.height / 2 - labH / 2 + idx * 8;
      lab.setAttribute(
        "style",
        `position:absolute;left:${labLeft}px;top:${labTop}px;width:${labW}px;background:#e53935;color:#fff;font:700 13px/1.25 'Segoe UI',Arial;padding:8px 10px;border-radius:6px;box-shadow:0 2px 8px rgba(0,0,0,.25)`,
      );
      root.appendChild(lab);

      const x1 = labLeft + labW;
      const y1 = labTop + labH / 2;
      const x2 = r.left - 6;
      const y2 = r.top + r.height / 2;
      const line = document.createElementNS(svgNS, "line");
      line.setAttribute("x1", String(x1));
      line.setAttribute("y1", String(y1));
      line.setAttribute("x2", String(x2));
      line.setAttribute("y2", String(y2));
      line.setAttribute("stroke", "#e53935");
      line.setAttribute("stroke-width", "3");
      line.setAttribute("marker-end", "url(#andon-arrow)");
      svg.appendChild(line);
    });
  });

  await wait(400);
  await page.screenshot({ path: OUT, fullPage: false });
  console.log("saved", OUT);
  await browser.close();
}

main().catch((e) => {
  console.error("FATAL", e);
  process.exit(1);
});
