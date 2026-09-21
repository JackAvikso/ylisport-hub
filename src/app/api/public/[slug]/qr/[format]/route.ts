import QRCode from "qrcode";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDatabase } from "@/db/client";
import { events } from "@/db/schema";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string; format: string }> },
) {
  const { slug, format } = await params;
  if (format !== "png" && format !== "pdf") notFound();
  const [event] = await getDatabase()
    .select({ name: events.name, publicSlug: events.publicSlug })
    .from(events)
    .where(eq(events.publicSlug, slug))
    .limit(1);
  if (!event) notFound();
  const publicUrl = `${new URL(request.url).origin}/v/${event.publicSlug}`;
  const png = await QRCode.toBuffer(publicUrl, {
    type: "png",
    width: 900,
    margin: 3,
    errorCorrectionLevel: "M",
  });
  if (format === "png")
    return new Response(new Uint8Array(png), {
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `inline; filename="${slug}-qr.png"`,
        "Cache-Control": "public, max-age=3600",
      },
    });
  const document = await PDFDocument.create();
  const page = document.addPage([595.28, 841.89]);
  const image = await document.embedPng(png);
  const font = await document.embedFont(StandardFonts.HelveticaBold);
  page.drawText(event.name.replace(/[^ -~]/g, ""), {
    x: 55,
    y: 760,
    size: 22,
    font,
    color: rgb(0.04, 0.15, 0.27),
  });
  page.drawImage(image, { x: 92, y: 255, width: 410, height: 410 });
  page.drawText(publicUrl, {
    x: 55,
    y: 215,
    size: 11,
    font,
    color: rgb(0.1, 0.1, 0.1),
  });
  const bytes = await document.save();
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${slug}-qr.pdf"`,
    },
  });
}
