import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("the homepage ships no JavaScript", async ({ page }) => {
  const scripts: string[] = [];
  page.on("request", (request) => {
    // The Speculation-Rules header's file is JSON that browsers fetch as a "script" request; it runs nothing.
    const rules = request.url().endsWith("/speculation.json");
    if (request.resourceType() === "script" && !rules) scripts.push(request.url());
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Emmanuel Chucks");
  expect(scripts).toEqual([]);
  expect(await page.locator("script").count()).toBe(0);
});

test("an unknown address shows the 404 page", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Not found");
});

test("the RSS feed lists every article and is linked from the homepage", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute(
    "href",
    "/rss.xml",
  );
  const response = await request.get("/rss.xml");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("xml");
  const xml = await response.text();
  expect(xml).toContain('<rss version="2.0"');
  expect(xml).toContain("https://emmanuelchucks.com/writing/benchmarking-ui-taste");
  expect(xml).toContain("https://emmanuelchucks.com/writing/assistant-evals");
  expect(xml).toContain("https://emmanuelchucks.com/writing/groqdictate");
});

test("the page never scrolls sideways", async ({ page }) => {
  await page.goto("/");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

// Safari plays a video only from a server that answers a byte range with just those bytes.
for (const path of [
  "/work/staff-chat",
  "/work/kontena",
  "/work/celebrant-and-vendors",
  "/work/groqdictate",
  "/work/datameter",
  "/work/terminal-call",
  "/writing/assistant-evals",
  "/writing/groqdictate",
]) {
  test(`clips on ${path} answer a range request with those bytes`, async ({ page, request }) => {
    await page.goto(path);
    // A clip's sources are attached when it nears the screen; until then the video carries them as attributes.
    const clips = await page
      .locator("video[data-hevc]")
      .evaluateAll((all) =>
        all.flatMap((v) => [v.getAttribute("data-hevc") ?? "", v.getAttribute("data-h264") ?? ""]),
      );
    expect(clips.length, "lists its clips").toBeGreaterThan(0);
    const answers = await Promise.all(
      clips.map(async (clip) => {
        const response = await request.get(clip, { headers: { Range: "bytes=0-1" } });
        return {
          clip,
          status: response.status(),
          range: response.headers()["content-range"],
          length: (await response.body()).length,
        };
      }),
    );
    for (const { clip, status, range, length } of answers) {
      expect({ status, length }, clip).toEqual({ status: 206, length: 2 });
      expect(range, clip).toMatch(/^bytes 0-1\/\d+$/u);
    }
  });
}

for (const path of [
  "/",
  "/work/staff-chat",
  "/work/kontena",
  "/work/celebrant-and-vendors",
  "/work/groqdictate",
  "/work/datameter",
  "/work/terminal-call",
  "/writing/benchmarking-ui-taste",
  "/writing/assistant-evals",
  "/writing/groqdictate",
  "/no-such-page",
]) {
  test(`text on ${path} meets WCAG AA contrast`, async ({ page }) => {
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
    expect(violations.flatMap((v) => v.nodes.map((n) => n.failureSummary))).toEqual([]);
  });
}

test("clips render a crisp poster immediately and toggle slow motion", async ({ page }) => {
  await page.goto("/work/staff-chat");
  const firstPoster = page.locator(".stage picture.poster img").first();
  await expect(firstPoster).toBeVisible();
  const loaded = await firstPoster.evaluate(
    (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
  );
  expect(loaded).toBe(true);

  const speed = page.locator("button.speed").first();
  await speed.scrollIntoViewIfNeeded();
  await expect(speed).toHaveAttribute("aria-pressed", "false");
  await speed.click();
  await expect(speed).toHaveAttribute("aria-pressed", "true");
});

const steps = (from: [number, number], to: [number, number]) =>
  Array.from({ length: 12 }, (_, i) => ({
    x: from[0] + ((to[0] - from[0]) * (i + 1)) / 12,
    y: from[1] + ((to[1] - from[1]) * (i + 1)) / 12,
  }));

test("the before and after divider follows a drag", async ({ page, isMobile, browserName }) => {
  test.skip(
    isMobile && browserName !== "chromium",
    "touch is dispatched through Chrome's protocol",
  );
  await page.goto("/work/kontena");
  const split = page.locator(".compare .split");
  await split.scrollIntoViewIfNeeded();
  const box = await split.boundingBox();
  if (box === null) throw new Error("no divider");
  const y = box.y + box.height * 0.4;
  const at = (f: number) => box.x + box.width * f;
  const divider = async () => split.evaluate((e) => Number(e.style.getPropertyValue("--t")));
  if (isMobile) {
    const cdp = await page.context().newCDPSession(page);
    const swipe = async (from: [number, number], to: [number, number]) => {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: from[0], y: from[1] }],
      });
      for (const point of steps(from, to)) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [point] });
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };
    await swipe([at(0.5), y], [at(0.15), y + 6]);
    expect(await divider()).toBeLessThan(0.25);
    const before = await page.evaluate(() => scrollY);
    await swipe([at(0.5), y], [at(0.5) + 8, y - 220]);
    await expect.poll(async () => page.evaluate(() => scrollY)).toBeGreaterThan(before + 100);
    return;
  }
  await page.mouse.move(at(0.5), y);
  await page.mouse.down();
  for (const point of steps([at(0.5), y], [at(0.02), y])) {
    await page.mouse.move(point.x, point.y);
  }
  await page.mouse.up();
  expect(await divider()).toBeLessThan(0.05);

  await page.mouse.move(at(0.5), y);
  await page.mouse.down();
  for (const point of steps([at(0.5), y], [at(0.98), y])) {
    await page.mouse.move(point.x, point.y);
  }
  await page.mouse.up();
  expect(await divider()).toBeGreaterThan(0.95);
});
