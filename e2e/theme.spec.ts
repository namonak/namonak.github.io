import { expect, test } from "@playwright/test";

test("uses the saved dark choice before rendering the selector", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("namonak.theme", "dark"));
  await page.goto("/");

  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(
    page.getByRole("button", { name: "테마: 다크. 다음: 시스템" }),
  ).toHaveText("☾");
});

test("cycles saved choices and resolves the system choice", async ({
  page,
}) => {
  await page.goto("/");

  const toggle = page.locator("[data-theme-toggle]");
  await expect(toggle).toHaveAccessibleName("테마: 시스템. 다음: 라이트");
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("namonak.theme")))
    .toBe("light");

  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await toggle.click();
  await expect(
    page.getByRole("button", { name: "테마: 시스템. 다음: 라이트" }),
  ).toHaveText("◐");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  const colors = await page.locator("body").evaluate((element) => {
    const styles = getComputedStyle(element);
    return { background: styles.backgroundColor, color: styles.color };
  });
  expect(colors.background).not.toBe(colors.color);
});
