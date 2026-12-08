"use client";
import Image from "next/image";
import { createContext, useContext, type ReactNode } from "react";
const ShortNames = createContext<Record<string, string>>({});
const LogoOnly = createContext(false);
const Logos = createContext<Record<string, string>>({});
export function SchoolLogos({
  logos,
  children,
  logoOnly = false,
  shortNames = {},
}: {
  logos: Record<string, string>;
  children: ReactNode;
  logoOnly?: boolean;
  shortNames?: Record<string, string>;
}) {
  return (
    <Logos.Provider value={logos}>
      <ShortNames.Provider value={shortNames}>
        <LogoOnly.Provider value={logoOnly}>{children}</LogoOnly.Provider>
      </ShortNames.Provider>
    </Logos.Provider>
  );
}
export function SchoolName({
  name,
  logoOnly: logoOnlyOverride,
  fullNameFallback = false,
}: {
  name: string | null | undefined;
  logoOnly?: boolean;
  fullNameFallback?: boolean;
}) {
  const logos = useContext(Logos);
  const defaultLogoOnly = useContext(LogoOnly);
  const logoOnly = logoOnlyOverride ?? defaultLogoOnly;
  const shortNames = useContext(ShortNames);
  const logo = name ? logos[name] : undefined;
  if (logoOnly && !logo)
    return (
      <span className="school-short-name">
        {name ? (fullNameFallback ? name : (shortNames[name] ?? name)) : ""}
      </span>
    );
  return (
    <span
      className={`school-name-with-logo${logoOnly ? " school-logo-only" : ""}`}
    >
      {logo ? (
        <Image
          src={logo}
          alt={logoOnly ? (name ?? "Kõrgkool") : ""}
          width={28}
          height={28}
          unoptimized
          className="school-result-logo"
        />
      ) : null}
      {!logoOnly ? <span className="school-name-text">{name}</span> : null}
    </span>
  );
}
