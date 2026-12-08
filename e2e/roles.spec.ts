import { expect, test } from "@playwright/test";

const password = process.env.E2E_DEMO_PASSWORD;

async function login(page: import("@playwright/test").Page, username: string) {
  await page.goto("/login");
  await page.getByLabel("Kasutajanimi").fill(username);
  await page.getByLabel("Parool", { exact: true }).fill(password!);
  await page.getByRole("button", { name: "Asju ajama" }).click();
  await expect(page.getByRole("heading", { name: "Üritused" })).toBeVisible();
}

async function openDemoEvent(page: import("@playwright/test").Page) {
  const eventLink = page
    .getByRole("main")
    .getByRole("link", { name: /Ylisport Hubi demo/ })
    .first();
  const eventPath = await eventLink.getAttribute("href");
  expect(eventPath).toBeTruthy();

  await Promise.all([
    page.waitForURL((url) => url.pathname === eventPath),
    eventLink.click(),
  ]);

  return eventPath!;
}

test.describe("demo rollide ligipääs", () => {
  test.describe.configure({ timeout: 60_000 });

  test.skip(
    !password,
    "Vajab migreeritud demoandmebaasi ja E2E_DEMO_PASSWORD-i.",
  );

  test("administraator näeb kõiki ürituse haldusmooduleid", async ({
    page,
  }) => {
    await login(page, "demo-admin");
    await openDemoEvent(page);
    const modules = page.locator(".event-nav-links");

    await expect(
      modules.getByRole("link", { name: /Osalejate haldus/ }),
    ).toBeVisible();
    await expect(
      modules.getByRole("link", { name: /Spordialade lisamine/ }),
    ).toBeVisible();
    await expect(
      modules.getByRole("link", { name: /Tulemuste sisestamine/ }),
    ).toBeVisible();
    await expect(
      modules.getByRole("link", { name: /Üldtulemused/ }),
    ).toBeVisible();
    await expect(
      modules.getByRole("link", { name: /Autasustamine/ }),
    ).toBeVisible();
    await expect(
      modules.getByRole("link", { name: /Ürituse kasutajate haldus/ }),
    ).toBeVisible();
  });

  test("sisestaja näeb töövooge, kuid mitte administraatori seadeid", async ({
    page,
  }) => {
    await login(page, "demo-sisestaja");
    await openDemoEvent(page);
    const modules = page.locator(".event-nav-links");

    await expect(
      modules.getByRole("link", { name: /Spordialade lisamine/ }),
    ).toBeVisible();
    await expect(
      modules.getByRole("link", { name: /Tulemuste sisestamine/ }),
    ).toBeVisible();
    await expect(
      modules.getByRole("link", { name: /Üldtulemused/ }),
    ).toBeVisible();
    await expect(
      modules.getByRole("link", { name: /Autasustamine/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Ürituse seaded/ }),
    ).toHaveCount(0);
    await expect(
      modules.getByRole("link", { name: /Auditilogi/ }),
    ).toBeVisible();
  });

  test("esindaja näeb registreerimist ja väärtusliku osaleja lehte", async ({
    page,
  }) => {
    await login(page, "demo-esindaja");
    const eventPath = await openDemoEvent(page);
    const modules = page.locator(".event-nav-links");

    await expect(
      modules.getByRole("link", { name: /Võistkondade registreerimine/ }),
    ).toBeVisible();
    await expect(
      modules.getByRole("link", { name: /Osalejate haldus/ }),
    ).toHaveCount(0);
    await expect(
      modules.getByRole("link", { name: /Tulemuste sisestamine/ }),
    ).toHaveCount(0);
    await expect(
      modules.getByRole("link", { name: /Autasustamine/ }),
    ).toHaveCount(0);
    const registrationLink = modules.getByRole("link", {
      name: /Võistkondade registreerimine/,
    });
    const registrationPath = await registrationLink.getAttribute("href");
    expect(registrationPath).toBeTruthy();
    await Promise.all([
      page.waitForURL((url) => url.pathname === registrationPath),
      registrationLink.click(),
    ]);
    await expect(
      page.getByRole("heading", { name: "TÜ – registreerimine", exact: true }),
    ).toBeVisible();
    await expect(page.locator(".mvp-selection-form")).toHaveCount(0);

    await page.goto(`${eventPath}/vaartuslik-osaleja`);
    await expect(
      page.getByRole("heading", { name: "Väärtusliku osaleja valimine" }),
    ).toBeVisible();

    await page.goto(`${eventPath}/osalejad`);
    await expect(page).toHaveURL(new RegExp(`${eventPath}\\?error=forbidden`));
    await page.goto(`${eventPath}/aruanded`);
    await expect(page).toHaveURL(new RegExp(`${eventPath}\\?error=forbidden`));
  });
});
