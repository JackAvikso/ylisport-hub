import { expect, test } from "@playwright/test";

const password = process.env.E2E_DEMO_PASSWORD;

test.describe("majutuse põhitöövoog", () => {
  test.skip(
    !password,
    "Vajab migreeritud demoandmebaasi ja E2E_DEMO_PASSWORD-i.",
  );

  test("administraator näeb täielikku alusnimekirja ja saab Exceli eksportida", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel("Kasutajanimi").fill("demo-admin");
    await page.getByLabel("Parool", { exact: true }).fill(password!);
    await page.getByRole("button", { name: "Asju ajama" }).click();
    await expect(page.getByRole("heading", { name: "Üritused" })).toBeVisible();

    const eventLink = page
      .getByRole("main")
      .getByRole("link", { name: /Ylisport Hubi demo/ })
      .first();
    await eventLink.click();
    await page
      .locator(".event-nav-links")
      .getByRole("link", { name: /^Majutus/ })
      .click();

    await expect(
      page.getByRole("heading", { name: "Majutus", exact: true }),
    ).toBeVisible();
    await expect(page.getByText("107", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Määramata majutusüksust")).toBeVisible();
    const quickCards = page.locator(".lodging-admin-quick-grid > .data-panel");
    await expect(quickCards).toHaveCount(2);
    const cardBoxes = await Promise.all(
      [0, 1].map((index) => quickCards.nth(index).boundingBox()),
    );
    expect(cardBoxes.every(Boolean)).toBe(true);
    expect(
      Math.max(...cardBoxes.map((box) => box!.y)) -
        Math.min(...cardBoxes.map((box) => box!.y)),
    ).toBeLessThan(5);
    await expect(
      page.getByRole("heading", { name: "Tubade jaotamine" }),
    ).toBeVisible();
    const priceSettings = page.locator("details.lodging-price-settings");
    await expect(priceSettings).not.toHaveAttribute("open", "");
    await priceSettings.getByText("Muuda hindu", { exact: true }).click();
    await expect(priceSettings).toHaveAttribute("open", "");
    await expect(
      priceSettings.getByRole("heading", { name: "Hinnad" }),
    ).toBeVisible();
    await expect(
      page.getByText("Hotell", { exact: true }).first(),
    ).toBeVisible();
    await page
      .getByRole("navigation", { name: "Majutuskoha tüübid" })
      .getByRole("link", { name: "Hostel" })
      .click();
    await expect(
      page.getByRole("heading", { name: "Hostel 1", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("navigation", { name: "Majutuskoha tüübid" })
      .getByRole("link", { name: "Majad" })
      .click();
    await expect(
      page.getByText("Maja 5", { exact: true }).first(),
    ).toBeVisible();

    const views = page.getByRole("navigation", { name: "Majutuse vaated" });
    await views.getByRole("link", { name: "Kokkuvõte", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Esindajate sisestus" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Kokkuvõte", exact: true }),
    ).toBeVisible();
    const summaryUrl = page.url();
    const editSchools = page.getByRole("link", {
      name: "Muuda ürituse kõrgkoole",
    });
    await editSchools.click();
    await expect(
      page.getByRole("heading", { name: "Ürituse kõrgkoolid" }),
    ).toBeVisible();
    await page.goto(summaryUrl);
    await views.getByRole("link", { name: "Majutujate nimekiri" }).click();
    await expect(
      page.getByRole("heading", { name: "Esindajate sisestus" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Majutujate nimekiri" }),
    ).toBeVisible();

    const exportLink = page.getByRole("link", { name: "Ekspordi Excel" });
    const href = await exportLink.getAttribute("href");
    expect(href).toBeTruthy();
    const response = await page.request.get(href!);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    expect((await response.body()).byteLength).toBeGreaterThan(10_000);
  });
});
