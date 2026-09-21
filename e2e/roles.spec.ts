import { expect, test } from "@playwright/test";

const password = process.env.E2E_DEMO_PASSWORD;

async function login(page: import("@playwright/test").Page, username: string) {
  await page.goto("/login");
  await page.getByLabel("Kasutajanimi").fill(username);
  await page.getByLabel("Parool").fill(password!);
  await page.getByRole("button", { name: "Logi sisse" }).click();
  await expect(page.getByRole("heading", { name: "Üritused" })).toBeVisible();
}

test.describe("demo rollide ligipääs", () => {
  test.skip(
    !password,
    "Vajab migreeritud demoandmebaasi ja E2E_DEMO_PASSWORD-i.",
  );

  test("administraator näeb kõiki ürituse haldusmooduleid", async ({
    page,
  }) => {
    await login(page, "demo-admin");
    await page.getByRole("link", { name: /Spordiarvestuse demo/ }).click();
    const modules = page.locator(".event-modules");

    await expect(modules.getByRole("link", { name: /Osalejad/ })).toBeVisible();
    await expect(
      modules.getByRole("link", { name: /Spordialad/ }),
    ).toBeVisible();
    await expect(
      modules.getByRole("link", { name: /Tulemused/ }),
    ).toBeVisible();
    await expect(modules.getByRole("link", { name: /Aruanded/ })).toBeVisible();
    await expect(
      modules.getByRole("link", { name: /Kasutajad/ }),
    ).toBeVisible();
  });

  test("sisestaja näeb töövooge, kuid mitte administraatori seadeid", async ({
    page,
  }) => {
    await login(page, "demo-sisestaja");
    await page.getByRole("link", { name: /Spordiarvestuse demo/ }).click();
    const modules = page.locator(".event-modules");

    await expect(
      modules.getByRole("link", { name: /Spordialad/ }),
    ).toBeVisible();
    await expect(
      modules.getByRole("link", { name: /Tulemused/ }),
    ).toBeVisible();
    await expect(modules.getByRole("link", { name: /Aruanded/ })).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Üldandmed ja QR-kood/ }),
    ).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Auditilogi/ })).toHaveCount(0);
  });

  test("esindaja näeb ainult oma registreerimispaneeli", async ({ page }) => {
    await login(page, "demo-esindaja");
    const eventLink = page.getByRole("link", { name: /Spordiarvestuse demo/ });
    const eventPath = await eventLink.getAttribute("href");
    expect(eventPath).toBeTruthy();
    await eventLink.click();
    const modules = page.locator(".event-modules");

    await expect(
      modules.getByRole("link", { name: /Minu registreeringud/ }),
    ).toBeVisible();
    await expect(modules.getByRole("link", { name: /Osalejad/ })).toHaveCount(
      0,
    );
    await expect(modules.getByRole("link", { name: /Tulemused/ })).toHaveCount(
      0,
    );
    await modules.getByRole("link", { name: /Minu registreeringud/ }).click();
    await expect(
      page.getByRole("heading", { name: /Tartu Ülikool – registreerimine/ }),
    ).toBeVisible();

    await page.goto(`${eventPath}/osalejad`);
    await expect(page).toHaveURL(new RegExp(`${eventPath}\\?error=forbidden`));
    await page.goto(`${eventPath}/aruanded`);
    await expect(page).toHaveURL(new RegExp(`${eventPath}\\?error=forbidden`));
  });
});
