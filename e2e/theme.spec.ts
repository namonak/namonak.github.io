import { expect, test } from "@playwright/test";

test("uses the saved dark choice before rendering the selector", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("namonak.theme", "dark"));
  await page.goto("/");

  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("radio", { name: "다크" })).toBeChecked();
});

test("stores keyboard theme changes and resolves the system choice", async ({
  page,
}) => {
  await page.goto("/");

  const system = page.getByRole("radio", { name: "시스템" });
  await system.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "라이트" })).toBeChecked();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("namonak.theme")))
    .toBe("light");

  await system.check();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  const colors = await page.locator("body").evaluate((element) => {
    const styles = getComputedStyle(element);
    return { background: styles.backgroundColor, color: styles.color };
  });
  expect(colors.background).not.toBe(colors.color);
});
