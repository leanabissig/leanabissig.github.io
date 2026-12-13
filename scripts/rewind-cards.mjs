// Prints personal thank-you cards from a private list that is NOT part of this
// repository (names and contributions stay off the public website):
//
//   npm run build
//   node scripts/rewind-cards.mjs ../athlete-management/dankeskarten-2026/empfaenger.json ../athlete-management/dankeskarten-2026
//
// The list is a JSON array, one entry per card:
//   { "file": "anna", "lang": "de", "to": "Anna",
//     "part": [{ "value": "12", "label": "Massagen vor den Rennen" }] }
// `to` goes into the heading ("Danke, Anna."), `part` (up to three figures)
// under "Dein Beitrag 2026". `plural: true` addresses a group ("eure", "Euer
// Beitrag"), `message` replaces the words of thanks. All are optional; without
// them the card is the general one.
//
// Each card is printed twice: at 210 × 148 mm for email, and into druck/ at
// 216 × 154 mm with 3 mm of bleed on every side for a print shop.
// druck/…-alle-karten-druck.pdf holds all of them in one file, in list order.
// Uses Playwright's Chromium (PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH selects an
// installed Chrome).
import { mkdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const [listPath, outDir] = process.argv.slice(2);
if (!listPath || !outDir) throw new Error("Usage: node scripts/rewind-cards.mjs <list.json> <output folder>");
const list = JSON.parse(await readFile(listPath, "utf8"));
const root = fileURLToPath(new URL("../dist/", import.meta.url));
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
};
const server = createServer(async (request, response) => {
  let path = normalize(decodeURIComponent(new URL(request.url, "http://localhost").pathname));
  if (path.endsWith("/")) path += "index.html";
  try {
    const body = await readFile(join(root, path));
    response.writeHead(200, { "Content-Type": types[extname(path)] ?? "application/octet-stream" });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end();
  }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const { port } = server.address();
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ["--no-sandbox"],
});
try {
  await mkdir(resolve(outDir, "druck"), { recursive: true });
  const page = await browser.newPage();
  // Front and back of every card in list order, for print shops that take one file.
  const sides = [];
  for (const entry of list) {
    const lang = entry.lang === "en" ? "en" : "de";
    const query = new URLSearchParams();
    if (entry.to) query.set("to", entry.to);
    if (entry.part?.length) query.set("part", entry.part.map((part) => `${part.value};${part.label}`).join("|"));
    if (entry.plural) query.set("we", "1");
    if (entry.message) query.set("message", entry.message);
    await page.goto(`http://127.0.0.1:${port}/rewind/2026/card/${lang}/?${query}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    // A long name or label must not push anything off the card.
    const overflow = await page.evaluate(() =>
      [...document.querySelectorAll(".card-page")].some((side) => {
        const box = side.getBoundingClientRect();
        return [...side.querySelectorAll(".card-left *, .card-right *")].some((element) => {
          const r = element.getBoundingClientRect();
          return r.width && !element.closest("svg") && (r.bottom > box.bottom - 20 || r.right > box.right - 20);
        });
      }),
    );
    const path = resolve(outDir, `leana-bissig-danke-2026-${entry.file}.pdf`);
    await page.pdf({ path, preferCSSPageSize: true, printBackground: true, tagged: true });
    console.log(`${overflow ? "CHECK LAYOUT " : ""}${path}`);
    query.set("bleed", "1");
    await page.goto(`http://127.0.0.1:${port}/rewind/2026/card/${lang}/?${query}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({
      path: resolve(outDir, "druck", `leana-bissig-danke-2026-${entry.file}-druck.pdf`),
      preferCSSPageSize: true,
      printBackground: true,
    });
    sides.push(await page.evaluate(() => [...document.querySelectorAll(".card-page")].map((side) => side.outerHTML).join("")));
  }
  if (sides.length > 1) {
    await page.evaluate((html) => (document.body.innerHTML = html), sides.join(""));
    await page.waitForFunction(() => [...document.images].every((image) => image.complete));
    const path = resolve(outDir, "druck", "leana-bissig-danke-2026-alle-karten-druck.pdf");
    await page.pdf({ path, preferCSSPageSize: true, printBackground: true });
    console.log(`${path} (${sides.length} cards)`);
  }
} finally {
  await browser.close();
  server.close();
}
