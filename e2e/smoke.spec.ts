import { expect, test } from "@playwright/test";

test("sisselogimisvaade avaneb", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Asju ajama" })).toBeVisible();
  await expect(page.getByLabel("Kasutajanimi")).toBeVisible();
  await expect(page.getByLabel("Parool", { exact: true })).toBeVisible();
});

test("haldusvaade nõuab sisselogimist", async ({ page }) => {
  await page.goto("/haldus");
  await expect(page).toHaveURL(/\/login/);
});
