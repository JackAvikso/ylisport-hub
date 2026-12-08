import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { createLodgingXlsx } from "./lodging-export";

describe("majutuse Exceli eksport", () => {
  it("loob kolm loetavat töölehte ja säilitab tühjad voodikohad", async () => {
    const data = await createLodgingXlsx({
      eventName: "Talimängud 2026",
      rooms: [
        {
          category: "hotel",
          unitName: "Hotell",
          roomNumber: "21",
          largeRoomNote: true,
          schoolName: "Tartu Ülikool",
          period: "Neljapäev–pühapäev",
          info: "Vajab vaikset tuba",
          capacity: 2,
          extraBed: true,
          guests: { 1: "Mari Maasik", 3: "Jaan Tamm" },
          birthDates: { 1: "2000-02-29" },
        },
        {
          category: "hostel",
          unitName: "Hostel 1",
          roomNumber: "1",
          schoolName: "TalTech",
          period: "Reede–pühapäev",
          info: "",
          capacity: 2,
          extraBed: false,
          guests: {},
        },
        {
          category: "house",
          unitName: "Maja 1",
          roomNumber: "1",
          schoolName: "Eesti Maaülikool",
          period: "Reede–pühapäev",
          info: "",
          capacity: 2,
          extraBed: false,
          guests: {},
        },
      ],
    });
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(data);

    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual([
      "Hotell",
      "Hostel",
      "Majad",
    ]);
    const hotel = workbook.getWorksheet("Hotell")!;
    expect(hotel.getCell("D6").value).toBe("29.02.2000");
    expect(hotel.getCell("D8").value).toBe("");
    expect(hotel.getCell("A3").value).toBe("Täidetud 1/3 kohta");
    expect(hotel.getCell("A6").value).toBe("Tuba 21 L");
    expect(hotel.getCell("B7").value).toBe("Koht 2");
    expect(hotel.getCell("C7").value).toBe("");
    expect(hotel.getCell("B8").value).toBe("Lisavoodi");
    expect(hotel.getCell("C8").value).toBe("Jaan Tamm");
    expect(hotel.getCell("G6").value).toBe("Vajab vaikset tuba");
    expect(hotel.getCell("F6").fill).toMatchObject({
      type: "pattern",
      fgColor: { argb: "FFFFF1C7" },
    });

    expect(workbook.getWorksheet("Hostel")!.getCell("A6").value).toBe(
      "Hostel 1",
    );
    expect(workbook.getWorksheet("Majad")!.getCell("A6").value).toBe(
      "Maja 1 (Sportland)",
    );
  });
});
