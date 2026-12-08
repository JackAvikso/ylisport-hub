import { displayBirthDate } from "@/lodging/guest";
import { lodgingUnitName } from "@/lodging/room-name";
import ExcelJS from "exceljs";
import { lodgingRoomName } from "@/lodging/room-name";

export type LodgingExportRoom = {
  category: "hotel" | "hostel" | "house";
  unitName: string;
  roomNumber: string;
  largeRoomNote?: boolean;
  schoolName: string;
  period: string;
  info: string;
  capacity: number;
  extraBed: boolean;
  guests: Record<number, string>;
  birthDates?: Record<number, string>;
};

const navy = "FF082744";
const paleBlue = "FFF2F7FA";
const paleGreen = "FFE7F6EE";
const yellow = "FFFFF1C7";

export async function createLodgingXlsx(input: {
  eventName: string;
  rooms: LodgingExportRoom[];
}) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Ylisport Hub";
  const groups = [
    {
      name: "Hotell",
      category: "hotel" as const,
      title: "Hotelli majutusnimekiri",
    },
    {
      name: "Hostel",
      category: "hostel" as const,
      title: "Hosteli majutusnimekiri",
    },
    {
      name: "Majad",
      category: "house" as const,
      title: "Majade majutusnimekiri",
    },
  ];
  for (const group of groups) {
    const sheet = workbook.addWorksheet(group.name, {
      views: [{ state: "frozen", ySplit: 5, showGridLines: false }],
      pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1 },
    });
    sheet.columns = [
      { width: 24 },
      { width: 14 },
      { width: 28 },
      { width: 16 },
      { width: 28 },
      { width: 24 },
      { width: 40 },
    ];
    sheet.addRow([group.title]);
    sheet.mergeCells("A1:G1");
    sheet.getCell("A1").font = { bold: true, size: 16, color: { argb: navy } };
    sheet.addRow([`${input.eventName} · Reedest pühapäevani`]);
    sheet.mergeCells("A2:G2");
    sheet.getCell("A2").font = { italic: true, color: { argb: "FF607487" } };
    const categoryRooms = input.rooms.filter(
      (room) => room.category === group.category,
    );
    const totalBeds = categoryRooms.reduce(
      (sum, room) => sum + room.capacity + (room.extraBed ? 1 : 0),
      0,
    );
    const filled = categoryRooms.reduce(
      (sum, room) =>
        sum +
        Object.entries(room.guests).filter(
          ([slot, name]) => name.trim() && room.birthDates?.[Number(slot)],
        ).length,
      0,
    );
    sheet.addRow([`Täidetud ${filled}/${totalBeds} kohta`]);
    sheet.mergeCells("A3:G3");
    sheet.getCell("A3").fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: paleGreen },
    };
    sheet.getCell("A3").font = { bold: true, color: { argb: "FF086B49" } };
    sheet.addRow([]);
    const header = sheet.addRow([
      "Maja/toa number",
      "Koht",
      "Ööbija nimi",
      "Sünniaeg",
      "Majutuse saaja",
      "Periood",
      "Info",
    ]);
    header.font = { bold: true, color: { argb: "FFFFFFFF" } };
    header.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: navy },
    };
    header.alignment = { horizontal: "center", vertical: "middle" };

    let previousUnit = "";
    let roomIndex = 0;
    for (const room of categoryRooms) {
      if (group.category !== "hotel" && room.unitName !== previousUnit) {
        const section = sheet.addRow([lodgingUnitName(room.unitName)]);
        sheet.mergeCells(section.number, 1, section.number, 7);
        section.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: paleGreen },
        };
        section.font = { bold: true, color: { argb: "FF086B49" } };
        previousUnit = room.unitName;
      }
      const first = sheet.rowCount + 1;
      const slots = room.capacity + (room.extraBed ? 1 : 0);
      for (let index = 1; index <= slots; index += 1) {
        const row = sheet.addRow([
          lodgingRoomName(room),
          index > room.capacity ? "Lisavoodi" : `Koht ${index}`,
          room.guests[index] ?? "",
          displayBirthDate(room.birthDates?.[index]),
          room.schoolName,
          room.period,
          room.info,
        ]);
        row.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: roomIndex % 2 ? paleBlue : "FFFFFFFF" },
        };
        if (room.period === "Neljapäev–pühapäev")
          row.getCell(6).fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: yellow },
          };
        if (index > room.capacity) {
          row.getCell(2).font = { bold: true };
          row.getCell(2).fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFDDECF8" },
          };
          row.getCell(3).fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFDDECF8" },
          };
        }
      }
      const last = sheet.rowCount;
      for (const column of [1, 5, 6, 7]) {
        if (last > first) sheet.mergeCells(first, column, last, column);
        sheet.getCell(first, column).alignment = {
          vertical: "middle",
          wrapText: true,
        };
      }
      sheet.getCell(first, 1).font = { bold: true };
      roomIndex += 1;
    }
    sheet.eachRow((row) => {
      row.height = row.number === 5 ? 28 : 24;
    });
    sheet.autoFilter = { from: "A5", to: "G5" };
    sheet.addRow([]);
    const note = sheet.addRow([
      "Kollasega on märgitud neljapäevast saabujad. Täidetud kohal on olemas nii nimi kui ka sünniaeg.",
    ]);
    sheet.mergeCells(note.number, 1, note.number, 7);
    note.font = { italic: true, color: { argb: "FF607487" } };
  }
  return workbook.xlsx.writeBuffer();
}
