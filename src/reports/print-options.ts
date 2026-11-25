export const printReports = [
  { id: "performance", label: "Kõrgkoolide tulemusarvestus" },
  { id: "activity-ranking", label: "Kõrgkoolide aktiivsusarvestus" },
  { id: "activity-schools", label: "Kõrgkoolide osalused" },
  { id: "activity-participants", label: "Osalejate detailvaade" },
] as const;

export const printFormats = {
  xlsx: "Excel",
  docx: "Word",
  pdf: "PDF",
} as const;

export type PrintFormat = keyof typeof printFormats;
