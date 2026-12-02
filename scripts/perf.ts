// Usage: pnpm perf [base URL] [paths...]
import { chromium, devices } from "@playwright/test";
import process from "node:process";

const [base = "http://127.0.0.1:4321", ...given] = process.argv.slice(2);
const paths =
  given.length > 0
    ? given
    : [
        "/",
        "/work/staff-chat",
        "/work/kontena",
        "/work/celebrant-and-vendors",
        "/work/groqdictate",
        "/work/datameter",
        "/work/terminal-call",
      ];
const browser = await chromium.launch();
// Measure pages one at a time so they don't compete for the CPU.
for (const path of paths) {
  const context = await browser.newContext({ ...devices["Pixel 7"] });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  let bytes = 0;
  page.on("response", async (response) => {
    try {
      bytes += (await response.body()).length;
    } catch {
      // A response with no body (a redirect, a range answered elsewhere) adds nothing.
    }
  });
  await page.goto(base + path, { waitUntil: "load" });
  await page.waitForTimeout(1000);
  const frames = await page.evaluate(async () => {
    const times: number[] = [];
    let last = performance.now();
    let running = true;
    const tick = (t: number) => {
      times.push(t - last);
      last = t;
      if (running) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const end = document.documentElement.scrollHeight - innerHeight;
    for (let y = 0; y <= end; y += 12) {
      scrollTo(0, y);
      await new Promise((resolve) => {
        requestAnimationFrame(resolve);
      });
    }
    running = false;
    const sorted = times.toSorted((a: number, b: number) => a - b);
    const at = (q: number) => (sorted[Math.floor(sorted.length * q)] ?? 0).toFixed(1);
    return {
      frames: sorted.length,
      p50: at(0.5),
      p95: at(0.95),
      long: sorted.filter((t) => t > 34).length,
    };
  });
  console.info(path.padEnd(28), JSON.stringify(frames), `${(bytes / 1e6).toFixed(1)} MB`);
  await context.close();
}
await browser.close();
