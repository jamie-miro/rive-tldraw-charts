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

  await page.waitForTimeout(6000);

  // 1. Initial screenshot
  await page.screenshot({
    path: path.join(screenshotDir, "tldraw-test-3.png"),
    fullPage: false,
  });
  console.log("1. Saved tldraw-test-3.png");

  // Find chart center
  const chartCenter = await page.evaluate(() => {
    const el = Array.from(document.querySelectorAll("div")).find(
      (d) =>
        d.textContent?.includes("Quarterly Water Usage") &&
        d.getBoundingClientRect().width > 200
    );
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });

  const cx = chartCenter?.x ?? 550;
  const cy = chartCenter?.y ?? 450;

  // 3. Click to select
  await page.mouse.click(cx, cy);
  await page.waitForTimeout(400);

  // 4. Double-click to enter edit mode
  await page.mouse.dblclick(cx, cy);
  await page.waitForTimeout(600);

  const subtitleAfterEdit = await page.evaluate(() =>
    document.body.innerText.includes("Drag bars to adjust")
  );
  console.log("4. Edit mode (Drag bars to adjust):", subtitleAfterEdit);

  // 5. Find Q1 bar (first canvas) and drag down
  const q1Bar = await page.evaluate(() => {
    const canvases = document.querySelectorAll("canvas");
    if (canvases.length === 0) return null;
    const c = canvases[0];
    if (!c) return null;
    const r = c.getBoundingClientRect();
    return {
      x: r.left + r.width / 2,
      y: r.top + r.height * 0.5,
      dragToY: r.top + r.height * 0.85,
    };
  });

  if (q1Bar) {
    await page.mouse.move(q1Bar.x, q1Bar.y);
    await page.mouse.down();
    await page.mouse.move(q1Bar.x, q1Bar.dragToY, { steps: 10 });
    await page.waitForTimeout(300);
    await page.mouse.up();
    await page.waitForTimeout(500);
    console.log("5. Dragged Q1 bar down");
  }

  const q1ValueAfter = await page.evaluate(() => {
    const text = document.body.innerText;
    const match = text.match(/Q1\s*(\d+)%/);
    return match ? match[1] : null;
  });
  console.log("   Q1 value after drag:", q1ValueAfter);

  // 6. Screenshot after bar drag
  await page.screenshot({
    path: path.join(screenshotDir, "tldraw-test-4.png"),
    fullPage: false,
  });
  console.log("6. Saved tldraw-test-4.png");

  // 7. Click outside to exit edit mode
  await page.mouse.click(100, 100);
  await page.waitForTimeout(400);

  // 8. Drag chart to new position
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 150, cy + 200, { steps: 8 });
  await page.waitForTimeout(200);
  await page.mouse.up();
  await page.waitForTimeout(500);
  console.log("8. Dragged chart shape");

  const chartPosAfter = await page.evaluate(() => {
    const el = Array.from(document.querySelectorAll("div")).find(
      (d) =>
        d.textContent?.includes("Quarterly Water Usage") &&
        d.getBoundingClientRect().width > 200
    );
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top };
  });
  console.log("   Chart position after move:", chartPosAfter);

  // 9. Reselect chart and try resize - click on chart to select (it may have moved)
  const chartAfterMove = await page.evaluate(() => {
    const el = Array.from(document.querySelectorAll("div")).find(
      (d) =>
        d.textContent?.includes("Quarterly Water Usage") &&
        d.getBoundingClientRect().width > 200
    );
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  if (chartAfterMove) {
    await page.mouse.click(chartAfterMove.x, chartAfterMove.y);
    await page.waitForTimeout(500);
  }

  const handleInfo = await page.evaluate(() => {
    const handles = document.querySelectorAll(
      '[data-testid*="handle"], [data-testid*="Handle"], .tl-resize-handle, [class*="resize-handle"]'
    );
    if (handles.length === 0) return { count: 0, first: null };
    const first = handles[0];
    const r = first.getBoundingClientRect();
    return {
      count: handles.length,
      first: { x: r.left + r.width / 2, y: r.top + r.height / 2 },
    };
  });
  console.log("9. Resize handles:", handleInfo.count);

  if (handleInfo.first) {
    await page.mouse.move(handleInfo.first.x, handleInfo.first.y);
    await page.mouse.down();
    await page.mouse.move(handleInfo.first.x + 30, handleInfo.first.y + 30, {
      steps: 5,
    });
    await page.mouse.up();
    await page.waitForTimeout(300);
    console.log("   Attempted resize drag");
  }

  // 10. Final screenshot
  await page.screenshot({
    path: path.join(screenshotDir, "tldraw-test-5.png"),
    fullPage: false,
  });
  console.log("10. Saved tldraw-test-5.png");

  // Check for Error overlay
  const hasErrorOverlay = await page.evaluate(() =>
    document.body.innerText.includes("Error")
  );
  console.log("\nError overlay in body text:", hasErrorOverlay);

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
