import { chromium } from "playwright";
import * as path from "path";

const screenshotDir = "/Users/jamie-miro/Rive 1";

async function main() {
  const browser = await chromium.launch({
    args: ["--disable-web-security"],
  });
  const page = await browser.newPage();

  const consoleLogs: { type: string; text: string }[] = [];
  page.on("console", (msg) => {
    consoleLogs.push({ type: msg.type(), text: msg.text() });
  });

  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto("http://localhost:4000/", { waitUntil: "networkidle" });
  await page.reload({ waitUntil: "networkidle" });

  // Wait 6-8 seconds for tldraw and Rive WASM
  await page.waitForTimeout(7000);

  // 1. Initial state screenshot
  await page.screenshot({
    path: path.join(screenshotDir, "tldraw-test-1.png"),
    fullPage: false,
  });
  console.log("1. Saved tldraw-test-1.png");

  // Find the chart shape - look for element with "Quarterly Water Usage" or dark card
  const chartCenter = await page.evaluate(() => {
    const el = document.querySelector('[style*="background: rgb(13, 27, 42)"]') ||
      document.querySelector('[style*="background:#0d1b2a"]') ||
      Array.from(document.querySelectorAll("div")).find(
        (d) => d.textContent?.includes("Quarterly Water Usage") && d.getBoundingClientRect().width > 200
      );
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });

  if (!chartCenter) {
    console.log("Could not find chart - trying center of viewport");
  }

  // 3. Click to select the shape
  const clickX = chartCenter?.x ?? 550;
  const clickY = chartCenter?.y ?? 450;
  await page.mouse.click(clickX, clickY);
  await page.waitForTimeout(500);

  // Check for selection - tldraw shows selection handles/outline
  const hasSelection = await page.evaluate(() => {
    const selection = document.querySelector('[data-testid="selection.fg"]') ||
      document.querySelector('.tl-selection') ||
      document.querySelector('[class*="selection"]');
    return !!selection;
  });
  console.log("3. Selection outline visible:", hasSelection);

  // 4. Double-click to enter edit mode
  await page.mouse.dblclick(clickX, clickY);
  await page.waitForTimeout(800);

  const isEditing = await page.evaluate(() => {
    const sub = document.body.innerText;
    return sub.includes("Drag bars to adjust");
  });
  console.log("4. Edit mode (Drag bars to adjust visible):", isEditing);

  // 5. In edit mode, click/drag on a bar - find Q2 bar (index 1) center
  const barCenter = await page.evaluate(() => {
    const canvases = document.querySelectorAll("canvas");
    if (canvases.length < 2) return null;
    const c = canvases[1]; // Q2 bar
    if (!c) return null;
    const r = c.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height * 0.6 };
  });

  if (barCenter && isEditing) {
    await page.mouse.move(barCenter.x, barCenter.y);
    await page.mouse.down();
    await page.mouse.move(barCenter.x, barCenter.y + 80, { steps: 8 });
    await page.waitForTimeout(200);
    await page.mouse.up();
    await page.waitForTimeout(500);
    console.log("5. Dragged Q2 bar");
  }

  // 6. Final screenshot
  await page.screenshot({
    path: path.join(screenshotDir, "tldraw-test-2.png"),
    fullPage: false,
  });
  console.log("6. Saved tldraw-test-2.png");

  // Console errors
  const errors = consoleLogs.filter((e) => e.type === "error");
  console.log("\n--- Console errors ---");
  console.log("Count:", errors.length);
  errors.forEach((e) => console.log("  ", e.text));

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
