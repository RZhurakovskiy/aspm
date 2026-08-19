/**
 * Tiny probe: login, dump LayoutsList hrefs, capture 4 layout screenshots.
 * Run: node instruction/probe-layouts-nav.js
 */
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer-core");

const BASE = process.env.ANDON_URL || "http://localhost:8080";
const USER = process.env.ANDON_USER || "admin";
const PASS = process.env.ANDON_PASS || "kapralov";
const OUT = path.join(__dirname, "md", "screenshots");

const CHROME_CANDIDATES = [
  process.env.PUPPETEER_EXECUTABLE_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
].filter(Boolean);

function findBrowser() {
  const found = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
  if (!found) throw new Error("Chrome/Edge not found");
  return found;
}

async function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function shot(page, name) {
  const file = path.join(OUT, name);
  await page.screenshot({ path: file, fullPage: false });
  console.log("saved", name);
}

async function login(page) {
  await page.goto(BASE + "/login", { waitUntil: "networkidle2" });
  await wait(500);
  await page.waitForSelector("button.login-card__submit", { timeout: 10000 });
  const userSel = "input.login-card__field:not(.login-card__field--password)";
  const passSel = "input.login-card__field--password, input.login-card__field[type='password']";
  await page.waitForSelector(userSel, { timeout: 10000 });
  await page.click(userSel, { clickCount: 3 });
  await page.type(userSel, USER, { delay: 20 });
  await page.click(passSel, { clickCount: 3 });
  await page.type(passSel, PASS, { delay: 20 });
  const vals = await page.evaluate(() => {
    const u = document.querySelector("input.login-card__field:not(.login-card__field--password)");
    const p = document.querySelector("input.login-card__field--password, input[type='password']");
    return { user: u && u.value, passLen: p && p.value.length };
  });
  console.log("filledLogin=", JSON.stringify(vals));
  await page.click("button.login-card__submit");
  await Promise.race([
    page.waitForFunction(() => !window.location.pathname.includes("/login"), { timeout: 20000 }),
    wait(20000),
  ]);
  await wait(1000);
  console.log("afterLogin=", page.url());
  if (page.url().includes("/login")) {
    const body = await page.evaluate(() => document.body.innerText.slice(0, 400));
    throw new Error("login failed: " + body.replace(/\s+/g, " "));
  }
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({
    headless: true,
    executablePath: findBrowser(),
    defaultViewport: { width: 1440, height: 900 },
    args: ["--lang=ru-RU"],
  });
  const page = await browser.newPage();
  page.setDefaultTimeout(25000);

  console.log("browser=", findBrowser());
  console.log("base=", BASE);

  await login(page);

  await page.goto(BASE + "/LayoutsList/", { waitUntil: "networkidle2" });
  await wait(1200);
  console.log("layoutsListUrl=", page.url());

  const hrefs = await page.evaluate(() => {
    const needles = ["LayoutsList", "ChoosenLayout", "ControlPoints", "WorkPlaceList"];
    const all = Array.from(document.querySelectorAll("a[href]"))
      .map((a) => a.getAttribute("href") || "")
      .filter((h) => needles.some((n) => h.includes(n)));
    return Array.from(new Set(all)).slice(0, 20);
  });
  console.log("matchingHrefsCount=", hrefs.length);
  console.log("matchingHrefs=", JSON.stringify(hrefs, null, 2));

  // LayoutCard uses @click handlers, not <a href>. Resolve layout id.
  let layoutId = null;
  for (const h of hrefs) {
    const m = h.match(/\/(\d+)\/?$/);
    if (m) {
      layoutId = m[1];
      break;
    }
  }

  if (!layoutId) {
    layoutId = await page.evaluate(() => {
      const root = document.querySelector("#app");
      const walk = (vm) => {
        if (!vm) return null;
        const list = vm.layouts_list || (vm.$data && vm.$data.layouts_list);
        if (Array.isArray(list) && list.length && list[0].id != null) {
          return String(list[0].id);
        }
        const kids = vm.$children || [];
        for (let i = 0; i < kids.length; i++) {
          const found = walk(kids[i]);
          if (found) return found;
        }
        return null;
      };
      return walk(root && root.__vue__);
    });
  }

  if (!layoutId) {
    const card = await page.$(".layout-card__image-wrap");
    if (card) {
      await Promise.all([
        page.waitForNavigation({ waitUntil: "networkidle2", timeout: 15000 }).catch(() => {}),
        card.click(),
      ]);
      await wait(800);
      const m = page.url().match(/\/(\d+)/);
      if (m) layoutId = m[1];
    }
  }

  console.log("layoutId=", layoutId);
  console.log("layoutCards=", await page.$$eval(".layout-card", (els) => els.length).catch(() => -1));

  if (!layoutId) {
    console.log("SKIP screenshots: no layouts found");
    await browser.close();
    return;
  }

  const shots = [
    [BASE + "/LayoutsList/ChoosenLayout/" + layoutId, "12-1-choosen-layout-overview.png"],
    [BASE + "/LayoutsList/ControlPoints/" + layoutId, "14-1-control-points-overview.png"],
    [BASE + "/LayoutsList/WorkPlaceList/" + layoutId, "15-1-workplace-list.png"],
    [BASE + "/LayoutInterface/" + layoutId, "13-1-layout-interface.png"],
  ];

  for (const pair of shots) {
    const url = pair[0];
    const name = pair[1];
    await page.goto(url, { waitUntil: "networkidle2" });
    await wait(1200);
    console.log("shotUrl=", page.url());
    await shot(page, name);
  }

  await browser.close();
  console.log("done");
}

main().catch((err) => {
  console.error("FATAL", err);
  process.exit(1);
});
