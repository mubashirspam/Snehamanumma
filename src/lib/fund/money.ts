const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 });

/** 123456 paise → "₹1,234.56" */
export function formatINR(paise: number) {
  return inr.format(Math.round(paise) / 100);
}

/** Short form for tiles: ₹1.2L, ₹3.4Cr */
export function formatINRShort(paise: number) {
  const r = paise / 100;
  const abs = Math.abs(r);
  if (abs >= 1e7) return `₹${(r / 1e7).toFixed(abs >= 1e8 ? 0 : 1)}Cr`;
  if (abs >= 1e5) return `₹${(r / 1e5).toFixed(abs >= 1e6 ? 0 : 1)}L`;
  return formatINR(paise);
}

/** "1,250.50" or "1250" → 125050 paise; null when not a positive amount. */
export function parseRupees(input: unknown): number | null {
  const text = String(input ?? "").replace(/[₹,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const paise = Math.round(Number(text) * 100);
  return paise > 0 && paise <= 1e11 ? paise : null;
}
