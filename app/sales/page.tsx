"use client";
import { Plus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { DataGate } from "@/components/ui/DataGate";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { ExportButtons } from "@/components/ui/ExportButtons";
import { SaleForm } from "@/components/sales/SaleForm";
import { SalesList } from "@/components/sales/SalesList";
import { BillReceiptModal } from "@/components/sales/BillReceiptModal";
import { saleAmount, saleProfit, type Bill } from "@/lib/calc";
import { currentMonth, money, prettyDate, prettyMonth } from "@/lib/format";
import type { AppData } from "@/lib/types";

function SalesPage({ data }: { data: AppData }) {
  const params = useSearchParams();
  const router = useRouter();
  const [month, setMonth] = useState(currentMonth());
  const [activeBill, setActiveBill] = useState<Bill | null>(null);
  const open = params.get("new") === "1";
  const close = () => router.replace("/sales");

  const exportTables = () => {
    const rows = data.sales
      .filter((s) => s.date.startsWith(month))
      .sort((a, b) => a.date.localeCompare(b.date) || a.billNo - b.billNo);
    return [
      {
        title: `Sales Register — ${prettyMonth(month)}`,
        head: ["Date", "Bill", "Customer", "Mobile", "Category", "Product", "Size", "Sleeve", "Qty", "Price", "Amount", "Mode", "Profit"],
        numeric: [8, 9, 10, 12],
        rows: rows.map((s) => [
          prettyDate(s.date),
          s.billNo,
          s.customer,
          s.customerPhone || "",
          s.category,
          s.product,
          s.size,
          s.sleeve,
          s.qty,
          money(s.price),
          money(saleAmount(s)),
          s.paymentMode,
          money(saleProfit(data, s)),
        ]),
        foot: [
          "TOTAL",
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          rows.reduce((a, s) => a + s.qty, 0),
          "",
          money(rows.reduce((a, s) => a + saleAmount(s), 0)),
          "",
          money(rows.reduce((a, s) => a + saleProfit(data, s), 0)),
        ],
      },
    ];
  };

  return (
    <>
      <PageHeader
        title="Billing & Sales"
        subtitle="Barcode scan, client bills, WhatsApp/PDF sharing & auto stock deduction"
        actions={
          <>
            <ExportButtons build={exportTables} fileName="fashion-fire-sales" landscape />
            <Button size="sm" onClick={() => router.push("/sales?new=1")}>
              <Plus size={16} />
              New Bill
            </Button>
          </>
        }
      />
      <SalesList data={data} month={month} setMonth={setMonth} onViewBill={(b) => setActiveBill(b)} />
      {open && (
        <SaleForm
          data={data}
          open={open}
          onClose={close}
          onBillCreated={(b) => setActiveBill(b)}
        />
      )}
      <BillReceiptModal data={data} bill={activeBill} onClose={() => setActiveBill(null)} />
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <DataGate>{(d) => <SalesPage data={d} />}</DataGate>
    </Suspense>
  );
}
