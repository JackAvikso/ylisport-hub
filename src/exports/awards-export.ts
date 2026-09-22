import ExcelJS from "exceljs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { AwardsData, AwardPublicationState } from "@/awards/service";

function stateLabel(state: AwardPublicationState) {
  return state === "final"
    ? "Lõplikud tulemused"
    : state === "preliminary"
      ? "Esialgsed tulemused"
      : "Tulemus puudub";
}

function categoryLabel(category: "M" | "N" | "mixed") {
  return category === "M"
    ? "Mehed"
    : category === "N"
      ? "Naised"
      : "Ühisarvestus";
}

function publicationTime(value: Date | null) {
  if (!value) return "";
  return new Intl.DateTimeFormat("et-EE", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Europe/Tallinn",
  }).format(value);
}

function styleHeader(row: ExcelJS.Row) {
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF082744" },
  };
}

export async function createAwardsXlsx(data: AwardsData): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Spordiarvestus";
  const sportsSheet = workbook.addWorksheet("Spordialad", {
    views: [{ state: "frozen", ySplit: 2 }],
  });
  sportsSheet.addRow([`${data.event.name} – autasustamine`]);
  sportsSheet.addRow([
    "Ala nr",
    "Spordiala",
    "Olek",
    "Avaldatud",
    "Arvestus",
    "Koht",
    "ID",
    "Nimi",
    "Sugu",
    "Kõrgkool",
    "Esindatav kõrgkool",
    "Võistkond",
    "Tulemus",
  ]);
  for (const sport of data.sports) {
    if (sport.publicationState === "hidden" || sport.placements.length === 0) {
      sportsSheet.addRow([
        sport.displayOrder,
        sport.name,
        stateLabel(sport.publicationState),
        publicationTime(sport.publishedAt),
      ]);
      continue;
    }
    for (const placement of sport.placements)
      placement.members.forEach((member) =>
        sportsSheet.addRow([
          sport.displayOrder,
          sport.name,
          stateLabel(sport.publicationState),
          publicationTime(sport.publishedAt),
          categoryLabel(placement.category),
          placement.place,
          member.externalId,
          member.fullName,
          member.sex,
          member.institutionName,
          placement.representedInstitutionName,
          placement.teamName ?? "",
          placement.result,
        ]),
      );
  }
  sportsSheet.mergeCells(1, 1, 1, 13);
  sportsSheet.getRow(1).font = { bold: true, size: 16 };
  styleHeader(sportsSheet.getRow(2));
  sportsSheet.columns = [
    { width: 9 },
    { width: 24 },
    { width: 22 },
    { width: 20 },
    { width: 17 },
    { width: 10 },
    { width: 12 },
    { width: 26 },
    { width: 8 },
    { width: 28 },
    { width: 28 },
    { width: 24 },
    { width: 18 },
  ];
  sportsSheet.autoFilter = { from: "A2", to: "M2" };

  const activitySheet = workbook.addWorksheet("Aktiivsus");
  activitySheet.addRow(["Kõige aktiivsemad osalejad"]);
  activitySheet.addRow([
    "Olek",
    "Arvestus",
    "Koht",
    "ID",
    "Nimi",
    "Kõrgkool",
    "Osalusi",
  ]);
  for (const sex of ["M", "N"] as const)
    for (const winner of data.activityWinners[sex])
      activitySheet.addRow([
        stateLabel(data.activityPublicationState),
        sex === "M" ? "Mehed" : "Naised",
        winner.place,
        winner.externalId,
        winner.fullName,
        winner.institutionName,
        winner.total,
      ]);
  if (data.activityPublicationState === "hidden")
    activitySheet.addRow(["Tulemus puudub"]);
  activitySheet.mergeCells(1, 1, 1, 7);
  activitySheet.getRow(1).font = { bold: true, size: 16 };
  styleHeader(activitySheet.getRow(2));
  activitySheet.columns = [
    { width: 22 },
    { width: 14 },
    { width: 10 },
    { width: 12 },
    { width: 26 },
    { width: 28 },
    { width: 12 },
  ];

  const valuableSheet = workbook.addWorksheet("Väärtuslikemad");
  valuableSheet.addRow(["Kõrgkoolide väärtuslikemad osalejad"]);
  valuableSheet.addRow(["Kõrgkool", "ID", "Nimi", "Sugu"]);
  for (const participant of data.valuableParticipants)
    valuableSheet.addRow([
      participant.institutionName,
      participant.externalId,
      participant.fullName,
      participant.sex,
    ]);
  if (!data.event.representativeAwardsLockedAt)
    valuableSheet.addRow(["Tulemus puudub"]);
  else if (!data.valuableParticipants.length)
    valuableSheet.addRow(["Ükski kõrgkool ei ole valikut teinud"]);
  valuableSheet.mergeCells(1, 1, 1, 4);
  valuableSheet.getRow(1).font = { bold: true, size: 16 };
  styleHeader(valuableSheet.getRow(2));
  valuableSheet.columns = [
    { width: 30 },
    { width: 14 },
    { width: 28 },
    { width: 10 },
  ];
  return workbook.xlsx.writeBuffer();
}

function safe(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/–/g, "-");
}

export async function createAwardsPdf(data: AwardsData): Promise<ArrayBuffer> {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const pageSize: [number, number] = [595.28, 841.89];
  let page = pdf.addPage(pageSize);
  let y = 800;
  let pageNumber = 1;

  const footer = () => {
    page.drawText(`Lk ${pageNumber}`, {
      x: 520,
      y: 20,
      size: 8,
      font: regular,
    });
  };
  const newPage = () => {
    footer();
    pageNumber += 1;
    page = pdf.addPage(pageSize);
    y = 805;
  };
  const ensure = (height: number) => {
    if (y - height < 38) newPage();
  };
  const line = (
    text: string,
    options: {
      x?: number;
      size?: number;
      strong?: boolean;
      color?: ReturnType<typeof rgb>;
    } = {},
  ) => {
    const size = options.size ?? 9;
    ensure(size + 8);
    page.drawText(safe(text).slice(0, 105), {
      x: options.x ?? 38,
      y,
      size,
      font: options.strong ? bold : regular,
      color: options.color,
    });
    y -= size + 6;
  };

  line(data.event.name, {
    size: 18,
    strong: true,
    color: rgb(0.03, 0.15, 0.27),
  });
  line("Autasustamine", { size: 13, strong: true });
  line(
    `Avaldatud spordialasid ${data.publishedSportCount}/${data.sports.length}`,
    { size: 9 },
  );
  y -= 8;

  line("Kõige aktiivsemad osalejad", { size: 13, strong: true });
  line(stateLabel(data.activityPublicationState), {
    size: 8,
    strong: true,
    color: rgb(0.05, 0.5, 0.28),
  });
  if (data.activityPublicationState === "hidden") line("Tulemus puudub");
  else
    for (const sex of ["M", "N"] as const) {
      line(sex === "M" ? "Mehed" : "Naised", { size: 10, strong: true });
      if (!data.activityWinners[sex].length) line("Tulemus puudub", { x: 52 });
      for (const winner of data.activityWinners[sex])
        line(
          `${winner.place}  ${winner.externalId}  ${winner.fullName}  | ${winner.institutionName} | ${winner.total} osalust`,
          { x: 52, size: 8.5 },
        );
    }
  y -= 8;

  line("Kõrgkoolide väärtuslikemad osalejad", { size: 13, strong: true });
  if (!data.event.representativeAwardsLockedAt) line("Tulemus puudub");
  else if (!data.valuableParticipants.length)
    line("Ükski kõrgkool ei ole valikut teinud");
  else
    for (const participant of data.valuableParticipants)
      line(
        `${participant.institutionName} | ${participant.externalId} | ${participant.fullName} | ${participant.sex}`,
        { x: 52, size: 8.5 },
      );
  y -= 8;

  for (const sport of data.sports) {
    ensure(70);
    line(`${sport.displayOrder}. ${sport.name}`, { size: 12, strong: true });
    line(
      sport.publicationState === "hidden"
        ? stateLabel(sport.publicationState)
        : `${stateLabel(sport.publicationState)} | Avaldatud ${publicationTime(sport.publishedAt)}`,
      {
        size: 8,
        strong: true,
        color:
          sport.publicationState === "hidden"
            ? rgb(0.45, 0.48, 0.52)
            : rgb(0.05, 0.5, 0.28),
      },
    );
    if (sport.publicationState === "hidden") {
      line("Tulemus puudub", { x: 52 });
      y -= 6;
      continue;
    }
    const categories =
      sport.sexMode === "mixed" ? (["mixed"] as const) : (["M", "N"] as const);
    for (const category of categories) {
      line(categoryLabel(category), { x: 52, size: 9, strong: true });
      const placements = sport.placements.filter(
        (item) => item.category === category,
      );
      if (!placements.length)
        line("Esikolmiku tulemused puuduvad", { x: 66, size: 8 });
      for (const placement of placements) {
        line(
          `${placement.place} ${placement.teamName ?? placement.members[0]?.fullName ?? ""} | ${placement.result}`,
          { x: 66, size: 8.5, strong: true },
        );
        if (sport.form === "team")
          for (const member of placement.members)
            line(
              `${member.externalId}  ${member.fullName}  | ${member.institutionName}`,
              { x: 82, size: 7.8 },
            );
      }
    }
    y -= 7;
  }
  footer();
  const bytes = await pdf.save();
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
}
