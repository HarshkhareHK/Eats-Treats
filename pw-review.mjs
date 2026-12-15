import { chromium, devices } from "playwright";
import fs from "node:fs";

const BASE = process.env.BASE_URL || "http://localhost:3001";
const OUT = "pw-out";
fs.mkdirSync(OUT, { recursive: true });

const report = { base: BASE, steps: [], consoleErrors: [], pageErrors: [], failedRequests: [], brokenImages: [], findings: [] };
const log = (s) => { console.log(s); report.steps.push(s); };

function attachDiagnostics(page, label) {
  page.on("console", (msg) => {
    if (msg.type() === "error") report.consoleErrors.push(`[${label}] ${msg.text()}`);
  });
  page.on("pageerror", (err) => report.pageErrors.push(`[${label}] ${err.message}`));
  page.on("requestfailed", (req) => {
    const f = req.failure();
    report.failedRequests.push(`[${label}] ${req.method()} ${req.url()} — ${f ? f.errorText : "?"}`);
  });
  page.on("response", (res) => {
    if (res.status() >= 400) report.failedRequests.push(`[${label}] ${res.status()} ${res.url()}`);
  });
}

async function checkImages(page, label) {
  const broken = await page.evaluate(() =>
    Array.from(document.images)
      .filter((img) => img.complete && img.naturalWidth === 0)
      .map((img) => img.currentSrc || img.src)
  );
  for (const b of broken) report.brokenImages.push(`[${label}] ${b}`);
  return broken;
}

const browser = await chromium.launch();

/* ---------- DESKTOP PASS ---------- */
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
attachDiagnostics(page, "desktop");

try {
  log("Loading home page…");
  const resp = await page.goto(BASE, { waitUntil: "networkidle", timeout: 60000 });
  log(`Home status: ${resp?.status()}`);
  await page.waitForTimeout(2500);

  const title = await page.title();
  log(`Title: "${title}"`);

  const h1 = await page.locator("h1").count();
  log(`<h1> count on home: ${h1}`);
  if (h1 === 0) report.findings.push("No <h1> on home page (SEO/a11y: heading hierarchy).");
  if (h1 > 1) report.findings.push(`Multiple <h1> (${h1}) on home page.`);

  await checkImages(page, "home");
  await page.screenshot({ path: `${OUT}/01-home-desktop.png`, fullPage: true });

  // Hero CTA
  const orderNow = page.getByRole("link", { name: /order now/i }).first();
  log(`"Order Now" visible: ${await orderNow.isVisible()}`);

  // Menu: search + add
  await page.locator("#menu").scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  const addButtons = page.getByRole("button", { name: /^Add$/ });
  const addCount = await addButtons.count();
  log(`Menu "Add" buttons found: ${addCount}`);
  if (addCount > 0) {
    await addButtons.first().click();
    await page.waitForTimeout(600);
    const cartLabel = await page.getByRole("button", { name: /Cart \(/ }).first().innerText();
    log(`Navbar cart after add: "${cartLabel.trim()}"`);
  } else {
    report.findings.push("No 'Add' buttons found in menu — quick-add may be broken.");
  }

  // Search filter
  const search = page.getByPlaceholder(/search biryani/i);
  if (await search.count()) {
    await search.fill("biryani");
    await page.waitForTimeout(800);
    const cards = await page.locator(".menu-card-item").count();
    log(`Cards after searching 'biryani': ${cards}`);
    await search.fill("zzzznotathing");
    await page.waitForTimeout(600);
    const empty = await page.getByText(/No matching dishes/i).count();
    log(`Empty-state shown for bad search: ${empty > 0}`);
    await search.fill("");
    await page.waitForTimeout(400);
  }

  // Open cart drawer
  await page.getByRole("button", { name: /Cart \(/ }).first().click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/02-cart-drawer.png` });
  const checkoutBtn = page.getByRole("link", { name: /checkout/i }).or(page.getByRole("button", { name: /checkout/i }));
  log(`Checkout control in drawer: ${await checkoutBtn.count()}`);

  // Routes
  for (const [name, path] of [["checkout","/checkout"],["orders","/orders"],["admin","/admin"],["cart","/cart"]]) {
    const r = await page.goto(BASE + path, { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(1500);
    log(`Route ${path} → ${r?.status()}`);
    await checkImages(page, name);
    await page.screenshot({ path: `${OUT}/route-${name}.png`, fullPage: true });
  }

  // Theme toggle
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  const themeBtn = page.getByRole("button", { name: /switch to (light|dark) mode/i });
  if (await themeBtn.count()) {
    const beforeClass = await page.evaluate(() => document.documentElement.className);
    await themeBtn.first().click();
    await page.waitForTimeout(600);
    const afterClass = await page.evaluate(() => document.documentElement.className);
    log(`Theme toggle changed <html> class: ${beforeClass !== afterClass} (before="${beforeClass}" after="${afterClass}")`);
    await page.screenshot({ path: `${OUT}/03-light-mode.png`, fullPage: true });
    if (beforeClass === afterClass) report.findings.push("Theme toggle did not change <html> class — light mode may be non-functional.");
    await themeBtn.first().click();
    await page.waitForTimeout(400);
  } else {
    report.findings.push("Theme toggle button not found.");
  }

} catch (e) {
  report.findings.push(`Desktop pass threw: ${e.message}`);
  log(`ERROR (desktop): ${e.message}`);
}
await ctx.close();

/* ---------- MOBILE PASS ---------- */
try {
  const mctx = await browser.newContext({ ...devices["iPhone 13"] });
  const mpage = await mctx.newPage();
  attachDiagnostics(mpage, "mobile");
  log("Mobile: loading home…");
  await mpage.goto(BASE, { waitUntil: "networkidle", timeout: 60000 });
  await mpage.waitForTimeout(2500);
  // horizontal overflow check
  const overflow = await mpage.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  log(`Mobile horizontal overflow (px): ${overflow}`);
  if (overflow > 2) report.findings.push(`Mobile horizontal scroll overflow of ${overflow}px (layout breaks on small screens).`);
  await checkImages(mpage, "mobile-home");
  await mpage.screenshot({ path: `${OUT}/04-home-mobile.png`, fullPage: true });
  await mctx.close();
} catch (e) {
  report.findings.push(`Mobile pass threw: ${e.message}`);
  log(`ERROR (mobile): ${e.message}`);
}

await browser.close();

fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
console.log("\n========== SUMMARY ==========");
console.log("Console errors:", report.consoleErrors.length);
report.consoleErrors.slice(0, 15).forEach((e) => console.log("  •", e));
console.log("Page errors:", report.pageErrors.length);
report.pageErrors.slice(0, 15).forEach((e) => console.log("  •", e));
console.log("Failed requests/4xx-5xx:", report.failedRequests.length);
[...new Set(report.failedRequests)].slice(0, 20).forEach((e) => console.log("  •", e));
console.log("Broken images:", report.brokenImages.length);
[...new Set(report.brokenImages)].forEach((e) => console.log("  •", e));
console.log("Heuristic findings:", report.findings.length);
report.findings.forEach((e) => console.log("  •", e));
