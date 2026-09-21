import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Spordiarvestus",
  description: "Spordivõistluste tulemuste keskne haldus ja avaldamine",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="et">
      <body>{children}</body>
    </html>
  );
}
