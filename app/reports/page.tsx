"use client";
import { FileStack } from "lucide-react";
import { useState } from "react";
import { DataGate } from "@/components/ui/DataGate";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, Stat } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import { Field, Input } from "@/components/ui/Field";
import { MonthPicker } from "@/components/ui/MonthPicker";
import { ExportButtons } from "@/components/ui/ExportButtons";
import { Button } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { customTable, dailyTable, monthlyTable, weeklyTable } from "@/components/reports/reportTables";
import { metrics, monthRange, stockLines } from "@/lib/calc";
import { downloadExcel, type Table as T } from "@/lib/export";
import { currentMonth, fyLabel, money, num, prettyMonth, todayISO } from "@/lib/format";
import type { AppData } from "@/lib/types";

function ReportTable({ t }: { t: T }) {
  const numCols = new Set(t.numeric ?? []);
  return (
    <div className="-mx-4 overflow-x-auto sm:mx-0">
      <table className="w-full min-w-max border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            {t.head.map((h, i) => (
              <th
                key={h}
                className={cn(
                  "sticky top-0 bg-zinc-100 px-3 py-2 text-[11px] font-semibold uppercase text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
                  numCols.has(i) ? "text-right" : "text-left",
                  i === 0 && "left-0 z-10 pl-4 sm:pl-3"
                )}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {t.rows.map((r, ri) => {
            const empty = r.slice(2).every((c) => c === "₹0" || c === "0");
            return (
              <tr key={ri} className={cn(empty && "text-zinc-400 dark:text-zinc-600")}>
                {r.map((c, i) => (
                  <td
                    key={i}
                    className={cn(
                      "border-b border-zinc-100 px-3 py-2 dark:border-zinc-800",
                      numCols.has(i) && "text-right tabular",
                      i === 0 && "sticky left-0 bg-white pl-4 dark:bg-zinc-900 sm:pl-3"
                    )}
                  >
                    {c}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
        {t.foot && (
          <tfoot>
            <tr>
              {t.foot.map((c, i) => (
                <td
                  key={i}
                  className={cn(
                    "bg-brand-50 px-3 py-2.5 font-bold dark:bg-brand-900/30",
                    numCols.has(i) && "text-right tabular",
                    i === 0 && "sticky left-0 pl-4 sm:pl-3"
                  )}
                >
                  {c}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

function Reports({ data }: { data: AppData }) {
  const [tab, setTab] = useState<"daily" | "weekly" | "monthly" | "custom">("daily");
  const [month, setMonth] = useState(currentMonth());
  const [fromDate, setFromDate] = useState(`${currentMonth()}-01`);
  const [toDate, setToDate] = useState(todayISO());

  const t =
    tab === "daily"
      ? dailyTable(data, month)
      : tab === "weekly"
      ? weeklyTable(data, month)
      : tab === "monthly"
      ? monthlyTable(data, month)
      : customTable(data, fromDate, toDate);

  const [f, to] = tab === "custom" ? [fromDate, toDate] : monthRange(month);
  const m = metrics(data, f, to);

  const fullPack = async () => {
    const lines = stockLines(data);
    await downloadExcel(
      [
        dailyTable(data, month),
        weeklyTable(data, month),
        monthlyTable(data, month),
        {
          title: "Stock Balance",
          head: ["Barcode", "Category", "Product", "Size", "Sleeve", "In", "Sold", "Balance", "Value at Cost"],
          numeric: [5, 6, 7, 8],
          rows: lines.map((l) => [l.barcode, l.category, l.product, l.size, l.sleeve, l.inQty, l.sold, l.balance, Math.round(l.costValue)]),
        },
      ],
      `fashion-fire-full-report-${month}`
    );
  };

  return (
    <>
      <PageHeader
        title="Sales & Profit Reports"
        subtitle="Daily, Weekly, Monthly & Custom Date Range reports with Cash, GPay & Card split"
        actions={
          <>
            <ExportButtons build={() => [t]} fileName={`fashion-fire-${tab}-report`} landscape />
            <Button size="sm" variant="secondary" onClick={fullPack}>
              <FileStack size={16} />
              Full Pack
            </Button>
          </>
        }
      />
      <div className="mb-3">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "daily", label: "Daily" },
            { value: "weekly", label: "Weekly" },
            { value: "monthly", label: "Monthly" },
            { value: "custom", label: "Custom Range" },
          ]}
        />
      </div>

      {tab === "custom" ? (
        <div className="mb-4 grid max-w-md grid-cols-2 gap-3">
          <Field label="From Date">
            <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </Field>
          <Field label="To Date">
            <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </Field>
        </div>
      ) : (
        <div className="mb-4">
          <MonthPicker value={month} onChange={setMonth} label={tab === "monthly" ? fyLabel(month) : prettyMonth(month)} />
        </div>
      )}

      {tab !== "monthly" && (
        <>
          <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Period Sales" value={money(m.sales)} tone="brand" hint={`${num(m.pcs)} pcs · ${num(m.billsCount)} bills`} />
            <Stat label="Gross Profit" value={money(m.grossProfit)} tone="good" />
            <Stat label="Shop Expenses" value={money(m.expenses)} tone="bad" />
            <Stat label="Net Profit" value={money(m.netProfit)} tone={m.netProfit >= 0 ? "good" : "bad"} />
          </div>
          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Cash Received" value={money(m.cash)} />
            <Stat label="GPay / UPI" value={money(m.gpay)} />
            <Stat label="Card Payments" value={money(m.card)} />
            <Stat label="Credit / Pending" value={money(m.credit)} />
          </div>
        </>
      )}

      <Card title={t.title}>
        {t.subtitle && <p className="-mt-2 mb-3 text-xs text-zinc-500">{t.subtitle}</p>}
        <ReportTable t={t} />
      </Card>
    </>
  );
}

export default function Page() {
  return <DataGate>{(d) => <Reports data={d} />}</DataGate>;
}
