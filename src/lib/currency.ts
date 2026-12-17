/**
 * Shared Kenyan Shilling formatter.
 *
 * Uses the "KES" label (rather than the "Ksh" symbol that Intl produces for the
 * en-KE locale) so the label matches the rest of the app, and always renders
 * thousand separators with two decimals: 15000 -> "KES 15,000.00".
 */
const kesNumber = new Intl.NumberFormat('en-KE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatKES = (amount: number | string | null | undefined): string => {
  const value = Number(amount);
  const safe = Number.isFinite(value) ? value : 0;
  // Avoid "-KES 0.00" for tiny negative float noise.
  const rounded = Math.abs(safe) < 0.005 ? 0 : safe;
  const formatted = kesNumber.format(Math.abs(rounded));
  return rounded < 0 ? `-KES ${formatted}` : `KES ${formatted}`;
};

/** Whole-shilling variant for tight chart labels, e.g. "KES 15,000". */
export const formatKESCompact = (amount: number | string | null | undefined): string => {
  const value = Number(amount);
  const safe = Number.isFinite(value) ? value : 0;
  const formatted = new Intl.NumberFormat('en-KE', { maximumFractionDigits: 0 }).format(Math.abs(safe));
  return safe < 0 ? `-KES ${formatted}` : `KES ${formatted}`;
};
