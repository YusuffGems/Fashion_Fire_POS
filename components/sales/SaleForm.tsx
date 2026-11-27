"use client";
import { Minus, Plus, ScanLine, Trash2, UserCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Card";
import { ItemPicker, emptyItem, type ItemValue } from "@/components/stock/ItemPicker";
import { BarcodeScannerModal } from "@/components/stock/BarcodeScannerModal";
import { useToast } from "@/components/ui/Toast";
import { api, useData } from "@/lib/api";
import {
  balanceFor,
  costFor,
  customerDirectory,
  findStockByBarcode,
  isSleeveSplit,
  listItems,
  nextBillNo,
  stockLines,
  type Bill,
} from "@/lib/calc";
import { money, todayISO } from "@/lib/format";
import type { AppData, Sale } from "@/lib/types";

type Line = ItemValue & { barcode?: string; qty: number; price: number };
const blankLine = (): Line => ({ ...emptyItem, barcode: "", qty: 1, price: 0 });

export function SaleForm({
  data,
  open,
  onClose,
  onBillCreated,
}: {
  data: AppData;
  open: boolean;
  onClose: () => void;
  onBillCreated?: (bill: Bill) => void;
}) {
  const { refresh } = useData();
  const toast = useToast();
  const payModes = listItems(data, "payment");
  const existingCustomers = useMemo(() => customerDirectory(data), [data]);

  const [date, setDate] = useState(todayISO());
  const [billNo, setBillNo] = useState<number>(nextBillNo(data));
  const [customer, setCustomer] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [saveCustomerToBook, setSaveCustomerToBook] = useState(true);
  const [mode, setMode] = useState(payModes[0] ?? "Cash");
  const [lines, setLines] = useState<Line[]>([blankLine()]);
  const [saving, setSaving] = useState(false);

  const [scanOpen, setScanOpen] = useState(false);
  const [quickBarcode, setQuickBarcode] = useState("");

  const total = lines.reduce((a, l) => a + l.qty * l.price, 0);
  const priceHint = useMemo(() => {
    const ls = stockLines(data);
    return (l: Line) =>
      ls.find((s) => s.category === l.category && s.product === l.product && s.size === l.size)?.salePrice || 0;
  }, [data]);

  const setLine = (i: number, p: Partial<Line>) =>
    setLines((ls) =>
      ls.map((l, j) => {
        if (j !== i) return l;
        const n = { ...l, ...p };
        if ((p.size !== undefined || p.product !== undefined) && !l.price) n.price = priceHint(n) || 0;
        return n;
      })
    );

  // Auto-fill customer name when phone matches saved customer
  const handlePhoneChange = (val: string) => {
    setCustomerPhone(val);
    const clean = val.replace(/\s+/g, "");
    if (clean.length >= 6) {
      const matched = existingCustomers.find((c) => c.phone.replace(/\s+/g, "") === clean);
      if (matched && !customer) {
        setCustomer(matched.name);
      }
    }
  };

  // Add or increment item via scanned/typed barcode
  const handleBarcodeMatch = (code: string) => {
    const item = findStockByBarcode(data, code);
    if (!item) {
      toast(`No stock item found with barcode "${code}"`, "err");
      return;
    }
    setLines((prev) => {
      const idx = prev.findIndex(
        (l) =>
          l.category === item.category &&
          l.product === item.product &&
          l.size === item.size &&
          (l.sleeve || "") === (item.sleeve || "")
      );
      if (idx >= 0) {
        return prev.map((l, j) => (j === idx ? { ...l, qty: l.qty + 1 } : l));
      }
      const newLine: Line = {
        barcode: item.barcode,
        category: item.category,
        product: item.product,
        size: item.size,
        sleeve: item.sleeve || "",
        qty: 1,
        price: item.salePrice || 0,
      };
      if (prev.length === 1 && !prev[0].category && !prev[0].product) {
        return [newLine];
      }
      return [...prev, newLine];
    });
    toast(`Added ${item.product} (${item.size}) · ${money(item.salePrice)}`);
  };

  const reset = () => {
    setLines([blankLine()]);
    setCustomer("");
    setCustomerPhone("");
    setBillNo(nextBillNo(data) + 1);
  };

  const valid = lines.every((l) => l.category && l.product && l.size && l.qty > 0 && l.price >= 0);

  async function save() {
    if (!valid) return toast("Fill category, product, size, qty and price for every item", "err");
    setSaving(true);
    try {
      const cleanPhone = customerPhone.trim();
      const cleanName = customer.trim();

      const rows: Sale[] = lines.map((l) => ({
        date,
        billNo,
        customer: cleanName,
        customerPhone: cleanPhone,
        barcode: l.barcode || "",
        category: l.category,
        product: l.product,
        size: l.size,
        sleeve: isSleeveSplit(data, l.category) ? l.sleeve : "",
        qty: l.qty,
        price: l.price,
        paymentMode: mode,
        costPerPc: Math.round(costFor(data, l.category, l.product, l.size) * 100) / 100,
        remarks: "",
      }));

      const res = await api.add("sales", rows);

      // Save customer mobile separately to Customers collection if not already present
      if (saveCustomerToBook && (cleanPhone || cleanName)) {
        const alreadyExists = (data.customers || []).some(
          (c) =>
            (cleanPhone && c.phone.replace(/\s+/g, "") === cleanPhone.replace(/\s+/g, "")) ||
            (!cleanPhone && cleanName && c.name.toLowerCase() === cleanName.toLowerCase())
        );
        if (!alreadyExists) {
          await api.add("customers", {
            name: cleanName || "Customer",
            phone: cleanPhone,
            notes: "",
            createdAt: date,
          });
        }
      }

      await refresh();
      toast(`Bill #${billNo} saved · ${money(total)}`);

      const createdBill: Bill = {
        key: `${date}|${billNo}`,
        date,
        billNo,
        customer: cleanName,
        customerPhone: cleanPhone,
        paymentMode: mode,
        items: rows.map((r, idx) => ({ ...r, id: res.ids?.[idx] || idx + 1 })),
        total,
        profit: rows.reduce((a, r) => a + r.qty * (r.price - (r.costPerPc || 0)), 0),
      };

      reset();
      onClose();
      if (onBillCreated) onBillCreated(createdBill);
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Sheet
        open={open}
        onClose={onClose}
        title="New Client Billing"
        footer={
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs text-zinc-500">Overall Bill Total</div>
              <div className="text-xl font-extrabold text-brand-600 tabular dark:text-brand-400">{money(total)}</div>
            </div>
            <Button size="lg" onClick={save} disabled={saving || !valid}>
              {saving ? "Generating Bill…" : "Generate Final Bill"}
            </Button>
          </div>
        }
      >
        {/* Fast Barcode Scan Bar */}
        <div className="mb-4 rounded-2xl bg-zinc-900 p-3 text-white dark:bg-zinc-950 dark:ring-1 dark:ring-zinc-800">
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-zinc-300">
            <span>Quick Barcode Billing</span>
            <span>Scan label or type code</span>
          </div>
          <div className="flex gap-2">
            <input
              value={quickBarcode}
              onChange={(e) => setQuickBarcode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && quickBarcode.trim()) {
                  handleBarcodeMatch(quickBarcode);
                  setQuickBarcode("");
                }
              }}
              placeholder="Scan / enter barcode (e.g. FF1001)"
              className="h-10 flex-1 rounded-xl bg-zinc-800 px-3 text-sm text-white placeholder:text-zinc-400 outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="button"
              onClick={() => setScanOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              <ScanLine size={16} /> Scan
            </button>
          </div>
        </div>

        {/* Bill Header & Client Details */}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Bill Date">
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Bill No">
            <Input type="number" inputMode="numeric" value={billNo} onChange={(e) => setBillNo(Number(e.target.value))} />
          </Field>

          <Field label="Client Mobile No (for WhatsApp & Save)">
            <Input
              type="tel"
              inputMode="tel"
              list="ff-customer-phones"
              value={customerPhone}
              onChange={(e) => handlePhoneChange(e.target.value)}
              placeholder="e.g. 9876543210"
            />
            <datalist id="ff-customer-phones">
              {existingCustomers
                .filter((c) => c.phone)
                .map((c) => (
                  <option key={c.phone} value={c.phone}>
                    {c.name}
                  </option>
                ))}
            </datalist>
          </Field>

          <Field label="Client Name">
            <Input
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
              placeholder="e.g. Ravi Kumar"
            />
          </Field>

          {(customerPhone || customer) && (
            <label className="col-span-2 flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
              <input
                type="checkbox"
                checked={saveCustomerToBook}
                onChange={(e) => setSaveCustomerToBook(e.target.checked)}
                className="h-4 w-4 accent-brand-600"
              />
              <UserCheck size={14} className="text-brand-600" />
              Save client mobile number to Customer Directory
            </label>
          )}

          <Field label="Customer Payment Method" className="col-span-2">
            <div className="flex flex-wrap gap-1.5">
              {payModes.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setMode(p)}
                  className={`h-10 rounded-xl px-3.5 text-sm font-semibold ring-1 transition ${
                    mode === p
                      ? "bg-brand-600 text-white ring-brand-600 shadow-xs"
                      : "bg-white ring-zinc-200 hover:bg-zinc-50 dark:bg-zinc-900 dark:ring-zinc-700"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </Field>
        </div>

        {/* Item Lines */}
        {lines.map((l, i) => {
          const bal = l.size ? balanceFor(data, l.category, l.product, l.size, l.sleeve) : null;
          return (
            <div key={i} className="mt-4 rounded-2xl bg-zinc-50 p-3.5 ring-1 ring-zinc-200 dark:bg-zinc-950 dark:ring-zinc-800">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-bold">
                  Item {i + 1} {l.barcode ? <span className="ml-1 text-xs font-normal text-zinc-500">[{l.barcode}]</span> : null}
                </span>
                <div className="flex items-center gap-2">
                  {bal !== null && (
                    <Badge tone={bal - l.qty < 0 ? "bad" : bal < 10 ? "brand" : "good"}>
                      In stock: {bal}
                    </Badge>
                  )}
                  {lines.length > 1 && (
                    <button
                      onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                      aria-label="Remove item"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>
              <ItemPicker data={data} value={l} onChange={(v) => setLine(i, v)} allowQuickCreate />
              <div className="mt-3 grid grid-cols-2 gap-3">
                <Field label="Quantity">
                  <div className="flex h-11 items-center rounded-xl bg-white ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-700">
                    <button
                      type="button"
                      className="grid h-11 w-11 place-items-center"
                      onClick={() => setLine(i, { qty: Math.max(1, l.qty - 1) })}
                      aria-label="Less"
                    >
                      <Minus size={16} />
                    </button>
                    <input
                      type="number"
                      inputMode="numeric"
                      className="w-full bg-transparent text-center text-[15px] font-semibold outline-none"
                      value={l.qty}
                      onChange={(e) => setLine(i, { qty: Math.max(0, Number(e.target.value)) })}
                    />
                    <button
                      type="button"
                      className="grid h-11 w-11 place-items-center"
                      onClick={() => setLine(i, { qty: l.qty + 1 })}
                      aria-label="More"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </Field>
                <Field label="Selling Price / pc (₹)">
                  <Input
                    type="number"
                    inputMode="decimal"
                    value={l.price || ""}
                    placeholder="0"
                    onChange={(e) => setLine(i, { price: Number(e.target.value) })}
                  />
                </Field>
              </div>
              {l.qty * l.price > 0 && (
                <div className="mt-2 text-right text-sm text-zinc-600 dark:text-zinc-400">
                  Item Subtotal: <b className="tabular text-zinc-900 dark:text-white">{money(l.qty * l.price)}</b>
                </div>
              )}
            </div>
          );
        })}

        <Button variant="secondary" className="mt-3 w-full" onClick={() => setLines((ls) => [...ls, blankLine()])}>
          <Plus size={16} /> Add Another Product to Bill
        </Button>
      </Sheet>

      <BarcodeScannerModal
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        title="Scan Item for Bill"
        onDetected={(code) => handleBarcodeMatch(code)}
      />
    </>
  );
}
