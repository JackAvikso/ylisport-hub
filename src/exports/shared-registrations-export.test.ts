import ExcelJS from "exceljs";
import { PDFDocument } from "pdf-lib";
import { describe, it, expect } from "vitest";
import {
  combineRegistrationExports,
  registrationExportData,
  createSharedRegistrationsFile,
} from "./shared-registrations-export";
const person = {
  externalId: "001",
  name: "Mari Tamm",
  sex: "N",
  institution: "Tartu Ülikool",
};
describe("avalike registreeringute eksport", () => {
  it("säilitab individuaalala veerud ja ID algusnullid", async () => {
    const data = registrationExportData(
      "Üritus",
      "Mudamaadlus",
      "individual",
      [],
      [person],
    );
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(
      (await createSharedRegistrationsFile(data, "xlsx")) as ArrayBuffer,
    );
    expect(book.worksheets[0].getCell("A5").value).toBe("001");
    expect(book.worksheets[0].columnCount).toBe(4);
  });
  it("kaasab kõik tiimiliikmed ning tühja tiimi", () => {
    const data = registrationExportData(
      "Üritus",
      "Võrkpall",
      "team",
      [
        { id: "a", name: "Esimene", members: [{ ...person, order: 1 }] },
        { id: "b", name: "Teine", members: [] },
      ],
      [],
    );
    expect(data.rows).toHaveLength(2);
    expect(data.rows[0]).toEqual([
      "Esimene",
      "1",
      "001",
      "Mari Tamm",
      "N",
      "Tartu Ülikool",
    ]);
  });
  it("loob pika PDF-i ja Wordi faili", async () => {
    const data = registrationExportData(
      "Üritus",
      "Mudamaadlus",
      "individual",
      [],
      Array.from({ length: 80 }, () => person),
    );
    const pdf = await PDFDocument.load(
      new Uint8Array(await createSharedRegistrationsFile(data, "pdf")),
    );
    expect(pdf.getPageCount()).toBeGreaterThan(1);
    const word = await createSharedRegistrationsFile(data, "docx");
    expect(Buffer.from(new Uint8Array(word)).subarray(0, 2).toString()).toBe(
      "PK",
    );
  });
});

it("ühendab ainult valitud alade individuaal- ja tiimiread õigete veergudega", () => {
  const a = registrationExportData("Üritus", "A", "individual", [], [person]);
  const b = registrationExportData(
    "Üritus",
    "B",
    "team",
    [{ id: "b", name: "Tiim", members: [{ ...person, order: 1 }] }],
    [],
  );
  const data = combineRegistrationExports("Üritus", [
    { sportName: "A", data: a },
    { sportName: "B", data: b },
  ]);
  expect(data.rows).toEqual([
    ["A", "", "", "001", "Mari Tamm", "N", "Tartu Ülikool"],
    ["B", "Tiim", "1", "001", "Mari Tamm", "N", "Tartu Ülikool"],
  ]);
  expect(
    combineRegistrationExports("Üritus", [{ sportName: "A", data: a }]).rows,
  ).toHaveLength(1);
});
