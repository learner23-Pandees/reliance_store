import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const apiBaseURL =
  process.env.PLAYWRIGHT_API_URL ?? "http://localhost:8000";
const artifactDirectory =
  process.env.VALIDATION_ARTIFACT_DIR ??
  path.resolve(
    process.cwd(),
    "..",
    "validation",
    "runs",
    process.env.VALIDATION_RUN_ID ?? "local",
  );
const browserEvents = new WeakMap();

function apiUrl(path) {
  return new URL(path, `${apiBaseURL.replace(/\/$/, "")}/`).toString();
}

async function captureScreenshot(page, testInfo, name) {
  const screenshotPath = path.join(artifactDirectory, "screenshots", name);
  fs.mkdirSync(path.dirname(screenshotPath), { recursive: true });
  await page.screenshot({ path: screenshotPath, fullPage: true });
  await testInfo.attach(name, {
    path: screenshotPath,
    contentType: "image/png",
  });
}

async function getProduct(request, productId) {
  const response = await request.get(apiUrl(`/api/products/${productId}`));
  expect(response.status()).toBe(200);
  return response.json();
}

test.beforeEach(async ({ page }) => {
  const events = [];
  browserEvents.set(page, events);
  page.on("console", (message) => {
    if (message.type() === "error") {
      events.push(`console error: ${message.text()}`);
    }
  });
  page.on("pageerror", (error) => events.push(`page error: ${error.message}`));
  page.on("requestfailed", (request) => {
    events.push(
      `request failed: ${request.method()} ${new URL(request.url()).pathname}`,
    );
  });
  page.on("response", (response) => {
    if (response.status() >= 500) {
      events.push(
        `server error: ${response.status()} ${new URL(response.url()).pathname}`,
      );
    }
  });
});

test.afterEach(async ({ page }, testInfo) => {
  const events = browserEvents.get(page) ?? [];
  const logName = testInfo.title.replace(/[^a-z0-9._-]+/gi, "-");
  const logPath = path.join(artifactDirectory, "logs", `${logName}.log`);
  fs.mkdirSync(path.dirname(logPath), { recursive: true });
  fs.writeFileSync(
    logPath,
    events.length ? `${events.join("\n")}\n` : "No browser errors recorded.\n",
  );
  await testInfo.attach("browser-events.log", {
    path: logPath,
    contentType: "text/plain",
  });
});

test("search returns the matching active product", async ({ page }, testInfo) => {
  await page.goto("/");
  await page.getByLabel("Search products").fill("Wireless Headphones");

  const result = page
    .getByRole("row")
    .filter({ hasText: "Wireless Headphones" });
  await expect(result).toBeVisible();
  await expect(result).toContainText("Audio");
  await expect(result).toContainText("4");
  await expect(page.getByRole("row")).toHaveCount(2);
  await captureScreenshot(page, testInfo, "product-search.png");
});

test("blank search shows the active catalogue", async ({ page }, testInfo) => {
  await page.goto("/");
  await expect(page.getByRole("row")).toHaveCount(5);
  await expect(page.getByText("No products found.")).toHaveCount(0);
  await captureScreenshot(page, testInfo, "blank-search.png");
});

test("unknown and special-character searches show no matches", async ({
  page,
}) => {
  await page.goto("/");
  const search = page.getByLabel("Search products");

  const unknownSearch = page.waitForResponse(
    (response) =>
      response.url().includes("/api/products?search=") &&
      response.request().method() === "GET",
  );
  await search.fill("no-such-product-qa-8f31");
  expect((await unknownSearch).status()).toBe(200);
  await expect(page.getByText("No products found.")).toBeVisible();

  const specialSearch = page.waitForResponse(
    (response) =>
      response.url().includes("/api/products?search=") &&
      response.request().method() === "GET",
  );
  await search.fill("50%_off!");
  expect((await specialSearch).status()).toBe(200);
  await expect(page.getByText("No products found.")).toBeVisible();
});

test("overlong search input is rejected by the API", async ({ request }) => {
  const response = await request.get(
    apiUrl(`/api/products?search=${"x".repeat(101)}`),
  );
  expect(response.status()).toBe(422);
});

test("active product details include the expected catalogue fields", async ({
  request,
}) => {
  const product = await getProduct(request, 102);

  expect(product).toMatchObject({
    id: 102,
    name: "Wireless Headphones",
    category: "Audio",
    price: 2499,
    active: true,
  });
  expect(Number.isInteger(product.stock_quantity)).toBe(true);
});

test("missing and inactive product details return not found", async ({
  request,
}) => {
  const missing = await request.get(apiUrl("/api/products/999"));
  const inactive = await request.get(apiUrl("/api/products/105"));

  expect(missing.status()).toBe(404);
  expect(inactive.status()).toBe(404);
});

test("inventory results honor the low-stock threshold", async ({
  page,
  request,
}, testInfo) => {
  const response = await request.get(
    apiUrl("/api/products/low-stock?threshold=5"),
  );
  expect(response.status()).toBe(200);
  const lowStock = await response.json();
  expect(lowStock.map((product) => product.id).sort()).toEqual([102, 103]);
  expect(lowStock.every((product) => product.stock_quantity <= 5)).toBe(true);
  expect(lowStock.find((product) => product.id === 103).stock_quantity).toBe(0);

  await page.goto("/");
  const headphones = page
    .getByRole("row")
    .filter({ hasText: "Wireless Headphones" });
  await expect(headphones).toContainText("Low stock");
  await captureScreenshot(page, testInfo, "inventory-low-stock.png");
});

test("stock update refreshes inventory and restores the original quantity", async ({
  page,
  request,
}, testInfo) => {
  test.skip(
    process.env.STORE_VALIDATION_TARGET !== "isolated" ||
      process.env.ALLOW_INVENTORY_MUTATION !== "true",
    "Requires an explicitly isolated target and mutation authorization.",
  );

  const original = await getProduct(request, 102);
  const targetQuantity = original.stock_quantity === 0 ? 1 : 0;

  try {
    const update = await request.put(apiUrl("/api/products/102/stock"), {
      data: { quantity: targetQuantity },
    });
    expect(update.status()).toBe(200);
    expect((await update.json()).stock_quantity).toBe(targetQuantity);

    const refreshed = await getProduct(request, 102);
    expect(refreshed.stock_quantity).toBe(targetQuantity);

    const lowStockResponse = await request.get(
      apiUrl("/api/products/low-stock?threshold=5"),
    );
    expect(lowStockResponse.status()).toBe(200);
    expect(
      (await lowStockResponse.json()).some(
        (product) =>
          product.id === 102 && product.stock_quantity === targetQuantity,
      ),
    ).toBe(true);

    await page.goto("/");
    await page.getByLabel("Search products").fill("Wireless Headphones");
    const result = page
      .getByRole("row")
      .filter({ hasText: "Wireless Headphones" });
    await expect(result).toContainText(String(targetQuantity));
    await expect(result).toContainText("Low stock");
    await captureScreenshot(page, testInfo, "inventory-updated.png");
  } finally {
    const restore = await request.put(apiUrl("/api/products/102/stock"), {
      data: { quantity: original.stock_quantity },
    });
    expect(restore.status()).toBe(200);

    const restored = await getProduct(request, 102);
    expect(restored.stock_quantity).toBe(original.stock_quantity);
  }
});
