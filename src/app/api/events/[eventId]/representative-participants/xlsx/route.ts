import ExcelJS from "exceljs";
import { requireEventAccess } from "@/auth/session";
import { getRepresentativeParticipants } from "@/representatives/participants";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params;
  const access = await requireEventAccess(eventId);
  if (access.role !== "representative")
    return new Response("Ligipääs puudub.", { status: 403 });
  const data = await getRepresentativeParticipants(eventId, access.user.id);
  if (!data) return new Response("Kõrgkooli seost ei leitud.", { status: 404 });
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Osalejad", {
    views: [{ state: "frozen", ySplit: 2 }],
  });
  sheet.columns = [{ width: 7 }, { width: 42 }, { width: 7 }];
  sheet.mergeCells("A1:C1");
  sheet.getCell("A1").value = `${data.institutionName} · osalejad`;
  sheet.getCell("A1").font = { bold: true, size: 16 };
  const header = sheet.addRow(["ID", "Nimi", "Sugu"]);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF082744" },
  };
  for (const row of data.rows)
    sheet.addRow([row.externalId ?? "", row.fullName ?? "", row.sex ?? ""]);
  sheet.autoFilter = { from: "A2", to: "C2" };
  const bytes = await workbook.xlsx.writeBuffer();
  const filename = `${data.institutionName} osalejad.xlsx`;
  return new Response(bytes, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="osalejad.xlsx"; filename*=UTF-8''${encodeURIComponent(filename)}`,
    },
  });
}
