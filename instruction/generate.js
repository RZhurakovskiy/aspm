// Генерация PDF-инструкций.
// Всё для инструкций лежит в папке instruction/:
//   instruction/md/*.md     - исходники
//   instruction/generate.js - этот скрипт
//
// Рабочий цикл:
//   1. Правите markdown в instruction/md/
//   2. Из корня репо: pnpm run docs:pdf
//   3. Готово:
//      public/instruction/01-….pdf, 02-….pdf, …  - части
//      public/instruction/andon-user-guide.pdf   - полная инструкция
//      src/config/instructionLibrary.js          - список для UI
//
// Frontmatter в .md (опционально):
//   ---
//   section: Общее
//   title: Общие элементы интерфейса
//   ---
// title по умолчанию - первый заголовок # …; section по умолчанию - «Инструкции».
const fs = require("fs");
const path = require("path");
const MarkdownIt = require("markdown-it");
const puppeteer = require("puppeteer-core");
const { PDFDocument, rgb, StandardFonts } = require("pdf-lib");

const CHROME_CANDIDATES = [
  process.env.PUPPETEER_EXECUTABLE_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean);

const REPO_ROOT = path.join(__dirname, "..");
const DOCS_DIR = path.join(__dirname, "md");
const OUTPUT_DIR = path.join(REPO_ROOT, "public", "instruction");
const LIBRARY_PATH = path.join(
  REPO_ROOT,
  "src",
  "config",
  "instructionLibrary.js",
);
const FULL_PDF_NAME = "andon-user-guide.pdf";
const LOGO_BLACK = path.join(REPO_ROOT, "public", "PC-simple-defects-black.png");
const COVER_PDF_NAME = "_cover.pdf";
/** Версия на титуле полного PDF - как на бейдже в углу экрана. */
const INSTRUCTION_VERSION = "1.1.4";

const md = new MarkdownIt({ html: false, linkify: true, breaks: false });

function findBrowserExecutable() {
  const found = CHROME_CANDIDATES.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    throw new Error(
      "Не найден Chrome/Edge. Укажите PUPPETEER_EXECUTABLE_PATH и снова запустите pnpm run docs:pdf",
    );
  }
  return found;
}

/**
 * @param {string} content
 * @returns {{ meta: Record<string, string>, body: string }}
 */
function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) {
    return { meta: {}, body: content };
  }

  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w+):\s*(.+?)\s*$/);
    if (!kv) continue;
    // Массивы вида [A, B] оставляем как строку - для PDF-генерации не нужны.
    meta[kv[1]] = kv[2].replace(/^["']|["']$/g, "");
  }

  return { meta, body: content.slice(match[0].length) };
}

function cleanBody(body) {
  return body
    .replace(/^\s+/, "")
    // Скрытые куски для авторов: <!-- ... --> не попадают в PDF (html:false иначе
    // показал бы теги как текст).
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/^←\s*\[Оглавление]\([^)]*\)\r?\n+/, "")
    // Технические ссылки на Vue-компоненты - не для конечного пользователя.
    .replace(
      /^\*\*Компонент:\*\*[^\n]*(?:\r?\n(?!\*\*|\#)[^\n]*`[^`]*\.vue[^`]*`[^\n]*)*\r?\n?/gm,
      "",
    )
    .replace(/\n## См\. также\r?\n[\s\S]*?(?=\n## |$)/, "\n")
    // Ссылки на другие .md в отдельном PDF не открываются - оставляем только название.
    .replace(/\[([^\]]+)\]\(\d+-[^)]+\.md(?:#[^)]*)?\)/g, "$1")
    .replace(/\[([^\]]+)\]\(README\.md\)/g, "$1")
    .replace(/^- \[ \] /gm, "[ ] ")
    .replace(/^- \[x] /gim, "[x] ");
}

const SCREENSHOTS_DIR = path.join(__dirname, "md", "screenshots");

/**
 * Плейсхолдер в исходнике:
 *   > **СКРИНШОТ `имя.png`** - описание
 * (с отступом внутри списка и переносом описания на следующие строки `>`).
 *
 * HTML не вставляем: markdown-it с html:false показывает теги как текст.
 * Нет файла - блок пропускается (в PDF не попадает). Есть файл - картинка и подпись.
 * @param {string} body
 * @returns {string}
 */
function resolveScreenshotPlaceholders(body) {
  const lines = body.split(/\r?\n/);
  const out = [];

  for (let i = 0; i < lines.length; ) {
    const start = lines[i].match(
      /^[ \t]*>\s*\*\*СКРИНШОТ\s+`([^`]+)`\*\*\s*-\s*(.*)$/,
    );
    if (!start) {
      out.push(lines[i]);
      i += 1;
      continue;
    }

    const filename = start[1];
    const captionParts = [start[2]];
    i += 1;

    while (i < lines.length) {
      const cont = lines[i].match(/^[ \t]*>\s*(.*)$/);
      if (!cont) break;
      const rest = cont[1];
      if (/^\*\*СКРИНШОТ\s+`/.test(rest)) break;
      if (rest.trim() === "") {
        const next = lines[i + 1];
        if (next && /^[ \t]*>\s*\*\*СКРИНШОТ\s+`/.test(next)) break;
      }
      captionParts.push(rest);
      i += 1;
    }

    const caption = captionParts.join(" ").replace(/\s+/g, " ").trim();
    const filePath = path.join(SCREENSHOTS_DIR, filename);
    out.push("");
    if (fs.existsSync(filePath)) {
      const buf = fs.readFileSync(filePath);
      const ext = path.extname(filename).toLowerCase().replace(".", "") || "png";
      const mime =
        ext === "jpg" || ext === "jpeg"
          ? "image/jpeg"
          : ext === "webp"
            ? "image/webp"
            : "image/png";
      const dataUri = `data:${mime};base64,${buf.toString("base64")}`;
      const alt = (caption || filename).replace(/]/g, "");
      out.push(`![${alt}](${dataUri})`);
      out.push("");
      out.push(`*${caption}*`);
    } else {
      console.warn(`  ⚠ нет скриншота: ${filename}`);
    }
    out.push("");
  }

  return out.join("\n");
}

function extractTitle(meta, body) {
  if (meta.title) return meta.title;
  const heading = body.match(/^#\s+(.+)$/m);
  return heading ? heading[1].trim() : "Без названия";
}

function slugify(filename) {
  return filename.replace(/\.md$/, "").replace(/^\d+-/, "");
}

function padNum(n) {
  return String(n).padStart(2, "0");
}

const PAGE_CSS = `
	body {
		font-family: -apple-system, "Segoe UI", Arial, sans-serif;
		color: #1e1e1e;
		font-size: 13px;
		line-height: 1.55;
		padding: 0;
		margin: 0;
	}
	h1 { font-size: 21px; border-bottom: 2px solid #2d2d2d; padding-bottom: 8px; margin-top: 0; }
	h2 { font-size: 16px; margin-top: 26px; color: #2d2d2d; }
	h3 { font-size: 14px; margin-top: 18px; }
	blockquote {
		background: #f5f5f5;
		border-left: 4px solid #718896;
		margin: 12px 0;
		padding: 8px 14px;
		color: #444;
	}
	code { background: #f0f0f0; padding: 1px 5px; border-radius: 3px; font-size: 12px; }
	pre code { display: block; padding: 8px; overflow-x: auto; }
	table { border-collapse: collapse; width: 100%; margin: 12px 0; }
	th, td { border: 1px solid #ddd; padding: 6px 10px; text-align: left; font-size: 12px; }
	th { background: #2d2d2d; color: #fff; }
	img { max-width: 100%; display: block; margin: 12px 0; border: 1px solid #ddd; border-radius: 4px; }
	.shot-placeholder {
		background: #f0f0f0;
		border-left: 4px solid #718896;
		padding: 10px 14px;
		margin: 12px 0;
		color: #444;
		font-size: 12px;
	}
	.shot-placeholder code { background: #e4e4e4; }
	a { color: #2d5aa0; text-decoration: none; }
	hr { border: none; border-top: 1px solid #ddd; margin: 24px 0; }
	li { margin-bottom: 4px; }
`;

/** Удаляет ранее сгенерированные части и полный PDF, README не трогает. */
function cleanGeneratedPdfs() {
  if (!fs.existsSync(OUTPUT_DIR)) return;
  for (const name of fs.readdirSync(OUTPUT_DIR)) {
    if (
      name === FULL_PDF_NAME ||
      name === COVER_PDF_NAME ||
      /^\d+-.*\.pdf$/i.test(name)
    ) {
      fs.unlinkSync(path.join(OUTPUT_DIR, name));
    }
  }
}

/**
 * Титульный лист полного PDF: логотип + название инструкции.
 * @param {import('puppeteer-core').Browser} browser
 * @returns {Promise<string>} путь к одностраничному PDF
 */
async function writeCoverPdf(browser) {
  if (!fs.existsSync(LOGO_BLACK)) {
    throw new Error(`Нет логотипа: ${LOGO_BLACK}`);
  }
  const logoDataUri = `data:image/png;base64,${fs
    .readFileSync(LOGO_BLACK)
    .toString("base64")}`;
  const year = new Date().getFullYear();

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
  html, body { margin: 0; padding: 0; height: 100%; }
  body {
    font-family: "Times New Roman", Times, "Segoe UI", serif;
    color: #1a1a1a;
    background: #fff;
  }
  .page {
    box-sizing: border-box;
    min-height: 297mm;
    padding: 22mm 24mm 20mm;
    display: flex;
    flex-direction: column;
  }
  .head {
    text-align: center;
    border-bottom: 1.5px solid #2d2d2d;
    padding-bottom: 14px;
    margin-bottom: 0;
  }
  .head-kicker {
    margin: 0 0 6px;
    font-size: 12px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #555;
    font-family: "Segoe UI", Arial, sans-serif;
    font-weight: 600;
  }
  .head-system {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 0.02em;
    font-family: "Segoe UI", Arial, sans-serif;
  }
  .main {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 28mm 8mm;
  }
  .logo {
    width: 300px;
    max-width: 72%;
    height: auto;
    display: block;
    margin: 0 auto 28px;
  }
  .rule {
    width: 64px;
    height: 2px;
    background: #2d2d2d;
    margin: 0 auto 22px;
    border: none;
  }
  h1 {
    margin: 0 0 18px;
    font-size: 28px;
    font-weight: 700;
    letter-spacing: 0.01em;
    color: #1a1a1a;
    border: none;
    padding: 0;
    font-family: "Segoe UI", Arial, sans-serif;
    line-height: 1.25;
  }
  .meta {
    margin: 0;
    font-size: 13px;
    color: #444;
    font-family: "Segoe UI", Arial, sans-serif;
    line-height: 1.6;
  }
  .meta strong {
    color: #1a1a1a;
    font-weight: 600;
  }
  .foot {
    border-top: 1.5px solid #2d2d2d;
    padding-top: 12px;
    text-align: center;
    font-size: 12px;
    color: #555;
    font-family: "Segoe UI", Arial, sans-serif;
  }
</style>
</head>
<body>
  <div class="page">
    <header class="head">
      <p class="head-kicker">Производственный контур</p>
      <p class="head-system">Простои и дефекты</p>
    </header>
    <div class="main">
      <img class="logo" src="${logoDataUri}" alt="ПК ПРОСТОИ И ДЕФЕКТЫ" />
      <div class="rule"></div>
      <h1>Пользовательская инструкция</h1>
      <p class="meta">
        Версия документа: <strong>v${INSTRUCTION_VERSION}</strong><br />
        ${year}
      </p>
    </div>
    <footer class="foot">
      Справочное руководство по работе с системой
    </footer>
  </div>
</body>
</html>`;

  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "domcontentloaded", timeout: 15000 });
  const coverPath = path.join(OUTPUT_DIR, COVER_PDF_NAME);
  await page.pdf({
    path: coverPath,
    width: "210mm",
    height: "297mm",
    printBackground: true,
    margin: { top: "0", bottom: "0", left: "0", right: "0" },
    pageRanges: "1",
  });
  await page.close();
  return coverPath;
}

/**
 * @param {Array<{pdfPath: string, number: string}>} parts
 * @param {string | null} coverPath
 */
async function writeFullPdf(parts, coverPath) {
  const merged = await PDFDocument.create();
  const font = await merged.embedFont(StandardFonts.Helvetica);

  if (coverPath && fs.existsSync(coverPath)) {
    const coverBytes = fs.readFileSync(coverPath);
    const coverDoc = await PDFDocument.load(coverBytes);
    const coverPages = await merged.copyPages(
      coverDoc,
      coverDoc.getPageIndices(),
    );
    coverPages.forEach((p) => merged.addPage(p));
  }

  for (const part of parts) {
    const bytes = fs.readFileSync(part.pdfPath);
    const source = await PDFDocument.load(bytes);
    const indices = source.getPageIndices();
    const copied = await merged.copyPages(source, indices);

    copied.forEach((page, index) => {
      const label =
        copied.length > 1 ? `${part.number}.${index + 1}` : part.number;
      const { width, height } = page.getSize();
      const fontSize = 10;
      const textWidth = font.widthOfTextAtSize(label, fontSize);
      const padX = 6;
      const padY = 3;
      const boxW = textWidth + padX * 2;
      const boxH = fontSize + padY * 2;
      const boxX = width - boxW - 12;
      const boxY = height - boxH - 10;

      page.drawRectangle({
        x: boxX,
        y: boxY,
        width: boxW,
        height: boxH,
        color: rgb(1, 1, 1),
        opacity: 0.85,
      });
      page.drawText(label, {
        x: boxX + padX,
        y: boxY + padY,
        size: fontSize,
        font,
        color: rgb(0.25, 0.25, 0.25),
      });
      merged.addPage(page);
    });
  }

  const outPath = path.join(OUTPUT_DIR, FULL_PDF_NAME);
  fs.writeFileSync(outPath, await merged.save());
  return outPath;
}

/**
 * @param {Array<{section: string, title: string, pdf: string}>} items
 */
function writeLibraryConfig(items) {
  /** @type {Array<{section: string, items: Array<{title: string, pdf: string}>}>} */
  const groups = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (!last || last.section !== item.section) {
      groups.push({ section: item.section, items: [] });
    }
    groups[groups.length - 1].items.push({
      title: item.title,
      pdf: item.pdf,
    });
  }

  const content = `// Автогенерация: instruction/generate.js (pnpm run docs:pdf).
// Не редактируйте руками - правки потеряются.
// Источник: instruction/md/*.md

export const FULL_INSTRUCTION_PDF = "/instruction/${FULL_PDF_NAME}"

export const instructionLibrary = ${JSON.stringify(groups, null, "\t")}
`;

  fs.writeFileSync(LIBRARY_PATH, content, "utf8");
}

async function main() {
  if (!fs.existsSync(DOCS_DIR)) {
    throw new Error(
      `Нет папки ${DOCS_DIR}. Создайте instruction/md/ и положите туда .md файлы.`,
    );
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  cleanGeneratedPdfs();

  const files = fs
    .readdirSync(DOCS_DIR)
    .filter((f) => f.endsWith(".md"))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));

  if (!files.length) {
    throw new Error(`В ${DOCS_DIR} нет .md файлов.`);
  }

  const executablePath = findBrowserExecutable();
  console.log(`Браузер: ${executablePath}\n`);

  const browser = await puppeteer.launch({ headless: true, executablePath });
  const page = await browser.newPage();

  /** @type {Array<{section: string, title: string, pdf: string, pdfPath: string, number: string}>} */
  const parts = [];

  for (let index = 0; index < files.length; index++) {
    const file = files[index];
    if (file.toLowerCase() === "readme.md") continue;
    const raw = fs.readFileSync(path.join(DOCS_DIR, file), "utf8");
    const { meta, body } = parseFrontmatter(raw);
    if (String(meta.internal).toLowerCase() === "true") continue;
    const cleaned = resolveScreenshotPlaceholders(cleanBody(body));
    const title = extractTitle(meta, cleaned);
    const section = meta.section || "Инструкции";
    const number = (file.match(/^(\d+)/) || [])[1] || padNum(index + 1);
    const numberedName = `${number}-${slugify(file)}.pdf`;
    const pdfPath = path.join(OUTPUT_DIR, numberedName);

    const html = md.render(cleaned);
    const fullHtml = `<!doctype html><html><head><meta charset="utf-8"><style>${PAGE_CSS}</style></head><body>${html}</body></html>`;

    await page.setContent(fullHtml, {
      waitUntil: "domcontentloaded",
      timeout: 15000,
    });

    const contentHeightPx = await page.evaluate(
      () => document.body.scrollHeight,
    );
    const PAGE_WIDTH_MM = 190;
    const MARGIN_MM = 10;
    const PX_TO_MM = 25.4 / 96;
    const pageHeightMm = contentHeightPx * PX_TO_MM + MARGIN_MM * 2;

    await page.pdf({
      path: pdfPath,
      width: `${PAGE_WIDTH_MM + MARGIN_MM * 2}mm`,
      height: `${pageHeightMm}mm`,
      margin: {
        top: `${MARGIN_MM}mm`,
        bottom: `${MARGIN_MM}mm`,
        left: `${MARGIN_MM}mm`,
        right: `${MARGIN_MM}mm`,
      },
      printBackground: true,
      pageRanges: "1",
    });

    parts.push({
      section,
      title,
      pdf: `/instruction/${numberedName}`,
      pdfPath,
      number,
    });

    console.log(`✓ ${file} → ${numberedName}  [${section}] ${title}`);
  }

  const coverPath = await writeCoverPdf(browser);
  console.log(`✓ титульный лист → ${COVER_PDF_NAME} (v${INSTRUCTION_VERSION})`);

  await browser.close();

  const fullPath = await writeFullPdf(parts, coverPath);
  console.log(`✓ полный PDF → ${path.basename(fullPath)}`);

  if (coverPath && fs.existsSync(coverPath)) {
    fs.unlinkSync(coverPath);
  }

  writeLibraryConfig(parts);
  console.log(`✓ список UI → src/config/instructionLibrary.js`);

  console.log(
    `\nГотово: ${parts.length} частей + ${FULL_PDF_NAME}. Дальше - коммит PDF и instructionLibrary.js.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
