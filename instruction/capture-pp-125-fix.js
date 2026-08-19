/** Точечный досъём 20-10 / 20-16 / 20-19 на area 125 */
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer-core");

const BASE = process.env.ANDON_URL || "http://localhost:8080";
const USER = process.env.ANDON_USER;
const PASS = process.env.ANDON_PASS;
const PANEL =
  BASE +
  "/LayoutsList/WorkPlaceList/OperatorWorkPlace/ProductionPanel/125";
const OUT = path.join(__dirname, "md", "screenshots");
const CHROME = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => fs.existsSync(p));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitReady(page) {
  for (let i = 0; i < 50; i++) {
    const ok = await page.evaluate(() => {
      const t = document.body.innerText || "";
      return (
        t.includes("ПРОСТОИ") &&
        t.includes("БРАК") &&
        !t.includes("Загрузка простоев") &&
        !t.includes("Загрузка дефектов")
      );
    });
    if (ok) {
      await wait(1200);
      return;
    }
    await wait(500);
  }
}

async function main() {
  const browser = await puppeteer.launch({
    headless: true,
    executablePath: CHROME,
    defaultViewport: { width: 1440, height: 900 },
    args: ["--lang=ru-RU"],
  });
  const page = await browser.newPage();
  await page.goto(BASE + "/login", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("button.login-card__submit");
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
  await page.goto(PANEL, { waitUntil: "domcontentloaded" });
  await waitReady(page);

  await page.evaluate(() => {
    document.querySelector(".downtimes-panel")?.scrollIntoView({
      block: "center",
    });
  });
  await wait(600);
  await page.evaluate(() => {
    document.getElementById("andon-guide-overlay")?.remove();
    const card =
      [...document.querySelectorAll(".downtimes-panel__card")].find((c) =>
        c.querySelector(".downtimes-panel__card-timer"),
      ) ||
      [...document.querySelectorAll(".downtimes-panel__card")].find((c) =>
        /\d+:\d+/.test(c.innerText || ""),
      );
    const target = card || document.querySelector(".downtimes-panel");
    if (!target) return;
    const root = document.createElement("div");
    root.id = "andon-guide-overlay";
    root.setAttribute(
      "style",
      "position:fixed;inset:0;pointer-events:none;z-index:2147483647",
    );
    document.body.appendChild(root);
    const r = target.getBoundingClientRect();
    const box = document.createElement("div");
    box.setAttribute(
      "style",
      "position:absolute;left:" +
        (r.left - 5) +
        "px;top:" +
        (r.top - 5) +
        "px;width:" +
        (r.width + 10) +
        "px;height:" +
        (r.height + 10) +
        "px;border:3px solid #e53935;border-radius:8px",
    );
    root.appendChild(box);
  });
  await page.screenshot({
    path: path.join(OUT, "20-10-active-downtime-card.png"),
    fullPage: false,
  });
  console.log("saved 20-10");
  await page.evaluate(() =>
    document.getElementById("andon-guide-overlay")?.remove(),
  );

  await page.evaluate(() => {
    document.querySelector(".downtimes-panel")?.scrollIntoView({
      block: "center",
    });
  });
  await wait(400);
  await page.evaluate(() => {
    document.getElementById("andon-guide-overlay")?.remove();
    const panel = document.querySelector(".downtimes-panel");
    if (!panel) return;
    const root = document.createElement("div");
    root.id = "andon-guide-overlay";
    root.setAttribute(
      "style",
      "position:fixed;inset:0;pointer-events:none;z-index:2147483647",
    );
    document.body.appendChild(root);
    const r = panel.getBoundingClientRect();
    const box = document.createElement("div");
    box.setAttribute(
      "style",
      "position:absolute;left:" +
        (r.left - 5) +
        "px;top:" +
        (r.top - 5) +
        "px;width:" +
        (r.width + 10) +
        "px;height:" +
        (r.height + 10) +
        "px;border:3px solid #e53935;border-radius:8px",
    );
    root.appendChild(box);
  });
  await page.screenshot({
    path: path.join(OUT, "20-19-downtimes-section.png"),
    fullPage: false,
  });
  console.log("saved 20-19");
  await page.evaluate(() =>
    document.getElementById("andon-guide-overlay")?.remove(),
  );

  await page.evaluate(() => {
    const h = [...document.querySelectorAll("*")].find(
      (n) => (n.innerText || "").trim() === "БРАК",
    );
    if (h) h.scrollIntoView({ block: "start" });
  });
  await wait(700);
  const clicked = await page.evaluate(() => {
    const panels = [...document.querySelectorAll("section, .v-card, div")];
    const panel = panels.find(
      (p) =>
        (p.innerText || "").includes("БРАК") &&
        (p.innerText || "").includes("МАССОВЫЙ ДЕФЕКТ") &&
        p.querySelectorAll("button, .v-btn").length > 3,
    );
    const root = panel || document.body;
    const btn = [...root.querySelectorAll("button, .v-btn, .pp-button")].find(
      (b) => {
        const t = (b.innerText || "").replace(/\s+/g, " ").trim();
        return (
          t &&
          !/массовый|прочее|назад|отмен/i.test(t) &&
          t.length < 50
        );
      },
    );
    if (!btn) return null;
    btn.click();
    return btn.innerText.slice(0, 40);
  });
  console.log("defect", clicked);
  await wait(1500);
  await page.evaluate(() => {
    const h = [...document.querySelectorAll("*")].find(
      (n) => (n.innerText || "").trim() === "БРАК",
    );
    if (h) h.scrollIntoView({ block: "start" });
  });
  await wait(500);
  await page.screenshot({
    path: path.join(OUT, "20-16-defect-registered.png"),
    fullPage: false,
  });
  console.log("saved 20-16");

  await browser.close();
  console.log("done");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
