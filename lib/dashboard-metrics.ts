import type { Snapshot } from "./reporting";

export type Channel = "all" | "amazon" | "ingram";
export const channels = [
  { value: "all", label: "All channels" },
  { value: "amazon", label: "Amazon" },
  { value: "ingram", label: "IngramSpark" },
] as const;

// Monthly distributor totals have no individual transaction dates. Aggregate
// Amazon to the same reporting period when showing the combined series.
export function salesSeries(snapshot: Snapshot | null, channel: Channel) {
  if (channel === "amazon") return (snapshot?.daily ?? []).map(r => ({ period: r.date, copies: r.daily, cumulative: r.cumulative }));
  const byMonth = new Map<string, number>();
  const add = (period: string, copies: number) => byMonth.set(period, (byMonth.get(period) ?? 0) + copies);
  if (channel === "all") for (const r of snapshot?.daily ?? []) add(r.date.slice(0, 7), r.daily);
  for (const r of snapshot?.ingramMonthly ?? []) add(r.month, r.copies);
  let cumulative = 0;
  return [...byMonth.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([period, copies]) => ({ period, copies, cumulative: cumulative += copies }));
}

// Compare royalties by marketplace and royalty period, not aggregate cash
// subtraction: actual payouts may include adjustments and different FX rates.
export function expectedAmazonPayouts(snapshot: Snapshot | null) {
  const paid = (snapshot?.payments ?? []).filter(p => p.paymentStatus.toLowerCase() === "paid");
  const byMonth = new Map<string, number>();
  for (const sale of snapshot?.sales ?? []) {
    if (paid.some(p => p.marketplace === sale.marketplace && p.salesStart <= sale.date && sale.date <= p.salesEnd)) continue;
    const amount = sale.royaltyUsd ?? (sale.currency === "USD" ? sale.royalty : undefined);
    if (amount === undefined) continue;
    const month = sale.date.slice(0, 7);
    byMonth.set(month, (byMonth.get(month) ?? 0) + amount);
  }
  return [...byMonth.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, royalties]) => ({
    month, royalties: Math.round(royalties * 100) / 100,
  }));
}

// Only explicitly named retailers are attributed to a store. Monthly totals
// without a retailer breakdown remain unattributed.
export function ingramRetailers(snapshot: Snapshot | null) {
  const counts = new Map<string, number>();
  for (const month of snapshot?.ingramMonthly ?? []) {
    for (const row of month.retailers ?? []) counts.set(row.name, (counts.get(row.name) ?? 0) + row.copies);
    const unattributed = month.copies - (month.retailers ?? []).reduce((n,r)=>n+r.copies,0);
    if (unattributed > 0) counts.set("Retailer not reported", (counts.get("Retailer not reported") ?? 0) + unattributed);
  }
  return [...counts].sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0])).map(([name,copies])=>({name,copies}));
}
