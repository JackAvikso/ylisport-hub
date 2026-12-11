const euros = new Intl.NumberFormat("et-EE", {
  style: "currency",
  currency: "EUR",
});

export function formatBillingAmount(cents: number) {
  return euros.format(cents / 100);
}

export function billingAmountInput(cents: number | null) {
  return cents === null ? "" : (cents / 100).toFixed(2).replace(".", ",");
}

export function parseBillingAmount(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim();
  if (!normalized) return null;
  if (!/^\d{1,8}(?:[.,]\d{1,2})?$/.test(normalized)) return undefined;
  const [whole, fraction = ""] = normalized.split(/[.,]/);
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return cents <= 2_147_483_647 ? cents : undefined;
}
