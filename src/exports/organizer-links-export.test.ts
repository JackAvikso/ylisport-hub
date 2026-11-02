import ExcelJS from "exceljs";
import { PDFDocument, PDFName } from "pdf-lib";
import { describe, expect, it } from "vitest";
import {
  createOrganizerLinksDocx,
  createOrganizerLinksPdf,
  createOrganizerLinksXlsx,
} from "./organizer-links-export";

const data = {
  eventName: "Üliõpilaste talimängud",
  rows: [
    {
      name: "Võrkpall",
      url: "http://localhost:3000/registreeringud/v%C3%B5rkpall",
    },
    {
      name: "Pika nimega spordiala ning võistkondlik teatevõistlus",
      url: `http://localhost:3000/registreeringud/${"pikk-link-".repeat(15)}`,
    },
  ],
};
describe("korraldajate linkide eksport", () => {
  it("loob vormindatud Exceli täispikkade hüperlinkide ja prindipäisega", async () => {
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(await createOrganizerLinksXlsx(data));
    const sheet = book.worksheets[0];
    expect(sheet.getCell("A5").value).toBe("Võrkpall");
    expect(sheet.getCell("B6").hyperlink).toBe(data.rows[1].url);
    expect(sheet.getCell("B6").alignment.wrapText).toBe(true);
    expect(sheet.pageSetup.printTitlesRow).toBe("1:4");
    expect(sheet.rowCount).toBe(6);
  });
  it("loob Wordi dokumendi", async () => {
    const file = await createOrganizerLinksDocx(data);
    expect(file.subarray(0, 2).toString()).toBe("PK");
  });
  it("jaotab pika PDF-i lehtedele ning säilitab iga lingi", async () => {
    const rows = Array.from({ length: 70 }, (_, i) => data.rows[i % 2]);
    const doc = await PDFDocument.load(
      await createOrganizerLinksPdf({ ...data, rows }),
    );
    expect(doc.getPageCount()).toBeGreaterThan(1);
    const annotations = doc
      .getPages()
      .reduce((n, page) => n + (page.node.Annots()?.size() ?? 0), 0);
    expect(annotations).toBeGreaterThanOrEqual(rows.length);
    expect(
      doc.getPages().every((page) => page.node.has(PDFName.of("Contents"))),
    ).toBe(true);
  });
});
