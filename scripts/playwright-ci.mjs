import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { chromium } from "playwright";

const PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PORT}`;

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry until preview server listens
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Preview server did not become ready at ${url} within ${timeoutMs}ms`);
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function main() {
  const viteBin = resolve(process.cwd(), "node_modules/vite/bin/vite.js");
  const previewProc = spawn(
    process.execPath,
    [viteBin, "preview", "--host", "127.0.0.1", "--port", String(PORT), "--strictPort"],
    {
      cwd: process.cwd(),
      stdio: "ignore",
      detached: true,
    }
  );
  previewProc.unref();

  let browser;
  try {
    await waitForServer(`${BASE_URL}/login`);
    browser = await chromium.launch();

    // 1. Theme toggle persists across reloads on public /login page
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();

      await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
      const initialTheme = await page.evaluate(() =>
        document.documentElement.getAttribute("data-theme")
      );
      assert(initialTheme === "dark", `Expected initial theme dark, got ${initialTheme}`);

      await page.click('button[aria-label="Switch to light theme"]');
      const afterClick = await page.evaluate(() => ({
        attr: document.documentElement.getAttribute("data-theme"),
        cookie: document.cookie,
        localLen: window.localStorage.length,
      }));
      assert(afterClick.attr === "light", `Expected data-theme light, got ${afterClick.attr}`);
      assert(
        afterClick.cookie.includes("rs_theme=light"),
        `Expected rs_theme=light cookie, got ${afterClick.cookie}`
      );
      assert(afterClick.localLen === 0, `Expected localStorage to remain empty, got ${afterClick.localLen}`);

      await page.reload({ waitUntil: "networkidle" });
      const afterReload = await page.evaluate(() =>
        document.documentElement.getAttribute("data-theme")
      );
      assert(afterReload === "light", `Expected light theme to persist after reload, got ${afterReload}`);
      await context.close();
    }

    // 2. Zero horizontal overflow at 375px across public pages (/, /explore, /login, /register, /forgot-password)
    {
      const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
      const page = await context.newPage();
      await page.route("**/api/v1/repos*", async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ items: [], nextCursor: null }),
        });
      });

      for (const route of ["/", "/explore", "/login", "/register", "/forgot-password"]) {
        await page.goto(`${BASE_URL}${route}`, { waitUntil: "networkidle" });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        assert(!overflow, `Horizontal overflow detected at 375px on ${route}`);
      }
      await context.close();
    }

    // 3. Mobile drawer keyboard behavior (Enter open, Tab navigation, Escape closes & restores focus)
    //    and Ctrl+K search modal on built preview
    {
      const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
      const page = await context.newPage();

      // Set session hint cookie so startup refresh fires and stub /api/v1 endpoints cleanly
      await page.route("**/api/v1/auth/refresh", async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            accessToken: "fake-e2e-preview-access-token",
            user: {
              id: "u-preview-1",
              username: "preview-user",
              email: "preview@example.com",
              emailVerified: true,
              role: "user",
              createdAt: "2026-01-01T00:00:00.000Z",
            },
          }),
        });
      });
      await page.route("**/api/v1/users/preview-user/repos*", async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ items: [], nextCursor: null }),
        });
      });
      await page.route("**/api/v1/repos*", async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ items: [], nextCursor: null }),
        });
      });

      await page.addInitScript(() => {
        document.cookie = "rs_session=1; path=/";
      });

      await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
      await page.waitForSelector('button[aria-controls="rs-mobile-sidebar"]');

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      assert(!overflow, "Horizontal overflow detected at 375px on signed-in shell");

      await page.focus('button[aria-controls="rs-mobile-sidebar"]');
      await page.keyboard.press("Enter");
      assert(await page.isVisible("#rs-mobile-sidebar"), "Expected Enter to open mobile drawer");

      await page.keyboard.press("Tab");
      const focusedInsideDrawer = await page.evaluate(() =>
        Boolean(document.activeElement?.closest("#rs-mobile-sidebar"))
      );
      assert(focusedInsideDrawer, "Expected Tab to move focus into mobile drawer links");

      await page.keyboard.press("Escape");
      assert(!(await page.isVisible("#rs-mobile-sidebar")), "Expected Escape to close mobile drawer");
      const restoredToToggle = await page.evaluate(
        () => document.activeElement?.getAttribute("aria-controls") === "rs-mobile-sidebar"
      );
      assert(restoredToToggle, "Expected Escape to return focus to mobile drawer toggle");

      // Confirm Ctrl+K opens search dialog cleanly and Escape dismisses it
      await page.keyboard.press("Control+k");
      assert(
        await page.isVisible('div[role="dialog"]'),
        "Expected Ctrl+K to open search dialog"
      );
      await page.keyboard.press("Escape");
      assert(
        !(await page.isVisible('div[role="dialog"]')),
        "Expected Escape to close search dialog"
      );

      await context.close();
    }

    console.log("Playwright built-preview CI checks passed.");
  } finally {
    if (browser) await browser.close();
    if (previewProc.pid) {
      try {
        process.kill(-previewProc.pid, "SIGKILL");
      } catch {
        previewProc.kill("SIGKILL");
      }
    }
  }
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
