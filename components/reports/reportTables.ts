// Builds Daily / Weekly / Monthly / Custom Date Range report tables (screen, PDF, Excel).
import { customDateRows, dailyRows, monthlyRows, sumMetrics, weeklyRows, type Metrics } from "@/lib/calc";
import { dayName, fyLabel, money, num, prettyDate, prettyMonth } from "@/lib/format";
import type { Table } from "@/lib/export";
import type { AppData } from "@/lib/types";

const mcols = (m: Metrics, full: boolean) =>
  full
    ? [
        num(m.pcs),
        money(m.sales),
        money(m.cash),
        money(m.gpay),
        money(m.card),
        money(m.credit),
        money(m.grossProfit),
        money(m.expenses),
        money(m.netProfit),
      ]
    : [num(m.pcs), money(m.sales), money(m.cash), money(m.gpay + m.card), money(m.grossProfit), money(m.expenses), money(m.netProfit)];

const fullHead = ["Pcs", "Sales", "Cash", "GPay/UPI", "Card", "Credit", "Gross Profit", "Expenses", "Net Profit"];
const shortHead = ["Pcs", "Sales", "Cash", "GPay/Card", "Gross Profit", "Expenses", "Net Profit"];

export function dailyTable(d: AppData, ym: string): Table {
  const rows = dailyRows(d, ym);
  return {
    title: `Day-wise Sales & Profit Report — ${prettyMonth(ym)}`,
    head: ["Date", "Day", ...fullHead],
    numeric: [2, 3, 4, 5, 6, 7, 8, 9, 10],
    rows: rows.map((r) => [prettyDate(r.date), dayName(r.date), ...mcols(r, true)]),
    foot: ["GRAND TOTAL", "", ...mcols(sumMetrics(rows), true)],
  };
}

export function weeklyTable(d: AppData, ym: string): Table {
  const rows = weeklyRows(d, ym);
  return {
    title: `Week-wise Sales & Profit Report — ${prettyMonth(ym)}`,
    subtitle: "Mon–Sun weeks inside the month; grand total = whole month",
    head: ["Week", "From", "To", ...shortHead],
    numeric: [3, 4, 5, 6, 7, 8, 9],
    rows: rows.map((r) => [`Week ${r.week}`, prettyDate(r.from), prettyDate(r.to), ...mcols(r, false)]),
    foot: ["GRAND TOTAL", "", "", ...mcols(sumMetrics(rows), false)],
  };
}

export function monthlyTable(d: AppData, ym: string): Table {
  const rows = monthlyRows(d, ym);
  return {
    title: `Month-wise Sales & Profit Report — ${fyLabel(ym)}`,
    subtitle: "Financial year April–March",
    head: ["Month", ...shortHead],
    numeric: [1, 2, 3, 4, 5, 6, 7],
    rows: rows.map((r) => [prettyMonth(r.month), ...mcols(r, false)]),
    foot: ["GRAND TOTAL", ...mcols(sumMetrics(rows), false)],
  };
}

export function customTable(d: AppData, from: string, to: string): Table {
  const rows = customDateRows(d, from, to);
  return {
    title: `Custom Sales & Profit Report (${prettyDate(from)} to ${prettyDate(to)})`,
    head: ["Date", "Day", ...fullHead],
    numeric: [2, 3, 4, 5, 6, 7, 8, 9, 10],
    rows: rows.map((r) => [prettyDate(r.date), dayName(r.date), ...mcols(r, true)]),
    foot: ["GRAND TOTAL", "", ...mcols(sumMetrics(rows), true)],
  };
}
