import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import {
  createNonStopTemplate,
  parseNonStopWorkbook,
} from "./non-stop-workbook";

describe("Non-Stopi eraldi Exceli failid", () => {
  it("imports run clocks to hundredths of a second", async () => {
    const template = await createNonStopTemplate("run", [
      { id: "69", start: 1_200, finish: 8_245, net: 7_045, centimeters: null },
    ]);
    const rows = await parseNonStopWorkbook(template, "run");
    expect(rows).toMatchObject([
      { id: "69", startCentiseconds: 1_200, finishCentiseconds: 8_245 },
    ]);
  });

  it("imports and clears a single distance component", async () => {
    const template = await createNonStopTemplate("shot", [
      { id: "69", start: null, finish: null, net: null, centimeters: 645 },
      { id: "70", start: null, finish: null, net: null, centimeters: null },
    ]);
    expect(await parseNonStopWorkbook(template, "shot")).toMatchObject([
      { id: "69", centimeters: 645 },
      { id: "70", centimeters: null },
    ]);
  });

  it("rejects a file from the wrong component", async () => {
    const template = await createNonStopTemplate("jump", []);
    await expect(parseNonStopWorkbook(template, "shot")).rejects.toThrow(
      "Vale veerustik",
    );
  });

  it("rejects reversed times and duplicate IDs", async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Jooks");
    sheet.addRow([
      "ID",
      "Stardi tund",
      "Stardi minut",
      "Stardi sekund",
      "Stardi sajandik",
      "Lõpu tund",
      "Lõpu minut",
      "Lõpu sekund",
      "Lõpu sajandik",
      "Neto tund",
      "Neto minut",
      "Neto sekund",
      "Neto sajandik",
    ]);
    sheet.addRow(["69", 0, 1, 0, 0, 0, 0, 59, 99]);
    sheet.addRow(["69", 0, 0, 0, 0, 0, 0, 1, 0]);
    const rows = await parseNonStopWorkbook(
      await workbook.xlsx.writeBuffer(),
      "run",
    );
    expect(rows[0].error).toContain("Lõpuaeg");
    expect(rows[1].error).toContain("mitu korda");
  });

  it("accepts a net-only row and preserves the net value", async () => {
    const template = await createNonStopTemplate("run", [
      { id: "69", start: null, finish: null, net: 5_234, centimeters: null },
    ]);
    const [row] = await parseNonStopWorkbook(template, "run");
    expect(row).toMatchObject({
      id: "69",
      startCentiseconds: null,
      finishCentiseconds: null,
      netCentiseconds: 5_234,
    });
    expect(row.error).toBeUndefined();
  });
});
