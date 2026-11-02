import { mkdir, writeFile, readdir, readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import nodemailer from "nodemailer";

export function localMailEnabled() {
  return (
    process.env.NODE_ENV !== "production" &&
    (process.env.MAIL_MODE ?? "local") === "local"
  );
}
export function passwordLinkUrl(token: string) {
  const base =
    process.env.APP_URL ??
    (process.env.NODE_ENV !== "production" ? "http://localhost:3000" : "");
  const url = new URL(base);
  if (
    url.protocol !== "https:" &&
    !(
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    )
  )
    throw new Error("APP_URL peab olema HTTPS-aadress.");
  if (url.username || url.password) throw new Error("Vigane APP_URL");
  return new URL(
    `/taasta-parool?token=${encodeURIComponent(token)}`,
    url.origin,
  ).href;
}
export type LocalMail = {
  id: string;
  to: string;
  subject: string;
  text: string;
  url: string;
  createdAt: string;
};
const directory = () => path.join(process.cwd(), ".local-mail");
export async function sendPasswordMail(
  to: string,
  token: string,
  invitation: boolean,
) {
  const url = passwordLinkUrl(token);
  const subject = invitation
    ? "Ylisport Hub: määra oma parool"
    : "Ylisport Hub: parooli taastamine";
  const text = `${invitation ? "Sulle on loodud Ylisport Hubi konto." : "Sinu konto jaoks taotleti parooli taastamist."}\n\nMäära uus parool: ${url}\n\nLink kehtib 30 minutit ja seda saab kasutada ühe korra. Uue lingi tellimine tühistab varasema.\nKui sa taastamist ei taotlenud, võid seda kirja eirata.`;
  if (localMailEnabled()) {
    await mkdir(directory(), { recursive: true });
    const id = randomUUID();
    await writeFile(
      path.join(directory(), `${id}.json`),
      JSON.stringify({
        id,
        to,
        subject,
        text,
        url,
        createdAt: new Date().toISOString(),
      } satisfies LocalMail),
      { mode: 0o600, flag: "wx" },
    );
    return;
  }
  if (
    process.env.MAIL_MODE !== "smtp" ||
    !process.env.SMTP_HOST ||
    !process.env.MAIL_FROM
  )
    throw new Error("E-kirjade saatmine pole seadistatud.");
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    requireTLS: process.env.SMTP_SECURE !== "true",
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD ?? "" }
      : undefined,
    connectionTimeout: 10000,
    socketTimeout: 15000,
  });
  try {
    await transport.sendMail({
      from: process.env.MAIL_FROM,
      to,
      subject,
      text,
      disableFileAccess: true,
      disableUrlAccess: true,
    });
  } finally {
    transport.close();
  }
}
export async function readLocalMail(): Promise<LocalMail[]> {
  if (!localMailEnabled()) return [];
  try {
    const files = (await readdir(directory())).filter((name) =>
      /^[a-f0-9-]{36}\.json$/.test(name),
    );
    const messages = await Promise.all(
      files.map(
        async (name) =>
          JSON.parse(
            await readFile(path.join(directory(), name), "utf8"),
          ) as LocalMail,
      ),
    );
    return messages
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 30);
  } catch {
    return [];
  }
}
