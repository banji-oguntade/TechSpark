import { expect, test } from "@playwright/test";

test("parent creates a student and the student finishes Hello, World", async ({ page }) => {
  const email = `parent-${Date.now()}@example.com`;

  await page.goto("/signin");
  await page.getByTestId("dev-email").fill(email);
  await page.getByTestId("dev-login").click();
  await page.getByTestId("role-parent").click();

  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  const code = (await page.getByTestId("class-code").innerText()).trim();

  await page.getByTestId("add-student-toggle").click();
  await page.getByTestId("student-nickname").fill("Ada");
  await page.getByTestId("student-username").fill("ada");
  await page.getByTestId("student-pin").fill("1234");
  await page.getByTestId("student-consent").check();
  await page.getByTestId("add-student-submit").click();
  await expect(page.getByRole("status")).toContainText("ada");

  await page.goto("/student");
  await page.getByTestId("login-code").fill(code);
  await page.getByTestId("login-username").fill("ada");
  await page.getByTestId("login-pin").fill("0000");
  await page.getByTestId("student-login").click();
  await expect(page.getByTestId("login-error")).toBeVisible();
  await expect(page.getByTestId("login-code")).toHaveValue(code);
  await expect(page.getByTestId("login-username")).toHaveValue("ada");

  await page.getByTestId("login-pin").fill("1234");
  await page.getByTestId("student-login").click();
  await expect(page).toHaveURL(/\/learn$/);

  await page.getByRole("link", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "A first message" })).toBeVisible();
  await page.getByTestId("continue").click();

  await page.getByTestId("predict-option-1").click();
  await page.getByTestId("predict-check").click();
  await expect(page.getByTestId("predict-feedback")).toContainText("Not quite");
  await page.getByTestId("predict-option-0").click();
  await page.getByTestId("predict-check").click();
  await page.getByTestId("continue").click();

  await expect(page.getByRole("heading", { name: "Your turn" })).toBeVisible();
  await page.getByTestId("continue").click();

  await page.getByTestId("run-check").click();
  await expect(page.getByText("Failed: Prints Hello, World")).toBeVisible();
  await page.getByTestId("hint").click();
  await expect(page.getByText("Hint 1:")).toBeVisible();

  const editor = page.locator(".cm-content");
  await editor.click();
  await page.keyboard.press("Control+A");
  await page.keyboard.insertText("while (true) {}");
  await page.getByTestId("run-check").click();
  await expect(page.getByTestId("run-error")).toContainText("loop that never stops", { timeout: 15_000 });

  await editor.click();
  await page.keyboard.press("Control+A");
  await page.keyboard.insertText('console.log("Hello, World");');
  await page.getByTestId("run-check").click();
  await expect(page.getByText("Passed: Prints Hello, World")).toBeVisible();
  await page.getByTestId("continue").click();
  await expect(page.getByTestId("xp-gained")).toHaveText("+50 XP");

  await page.goto("/learn/bugs-and-comments");
  await expect(page).toHaveURL(/\/learn$/);

  await page.goto("/dashboard");
  await expect(page.getByRole("cell", { name: "1/13" })).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/learn");
  await expect(page.getByRole("heading", { name: "Order Matters" })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await page.screenshot({ path: "e2e/phone-learn.png", fullPage: true });
});
