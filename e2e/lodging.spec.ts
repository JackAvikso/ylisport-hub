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
    await page.getByLabel("Parool").fill(password!);
    await page.getByRole("button", { name: "Logi sisse" }).click();
    await expect(page.getByRole("heading", { name: "Üritused" })).toBeVisible();

    const eventLink = page.getByRole("link", { name: /Ylisport Hubi demo/ });
    await eventLink.click();
    await page
      .locator(".event-modules")
      .getByRole("link", { name: /^Majutus/ })
      .click();

    await expect(
      page.getByRole("heading", { name: "Majutus", exact: true }),
    ).toBeVisible();
    await expect(page.getByText("107", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Määramata majutusüksust")).toBeVisible();
    const quickCards = page.locator(".lodging-admin-quick-grid > .data-panel");
    await expect(quickCards).toHaveCount(3);
    const cardBoxes = await Promise.all(
      [0, 1, 2].map((index) => quickCards.nth(index).boundingBox()),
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
      page.getByText("Majutusmaja 1", { exact: true }).first(),
    ).toBeVisible();
    await page
      .getByRole("navigation", { name: "Majutuskoha tüübid" })
      .getByRole("link", { name: "Majad" })
      .click();
    await expect(
      page.getByText("Maja 5", { exact: true }).first(),
    ).toBeVisible();

    const views = page.getByRole("navigation", { name: "Majutuse vaated" });
    await views.getByRole("link", { name: "Kõrgkoolide kokkuvõte" }).click();
    await expect(
      page.getByRole("heading", { name: "Esindajate sisestus" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Hotellile jagatav link" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Majutuse kõrgkoolid" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Kõrgkoolide kokkuvõte" }),
    ).toBeVisible();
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
