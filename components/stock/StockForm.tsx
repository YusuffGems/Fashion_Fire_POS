"use client";
import { ScanLine, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { ItemPicker } from "@/components/stock/ItemPicker";
import { BarcodeScannerModal } from "@/components/stock/BarcodeScannerModal";
import { useToast } from "@/components/ui/Toast";
import { api, useData } from "@/lib/api";
import { isSleeveSplit } from "@/lib/calc";
import { money, todayISO } from "@/lib/format";
import type { AppData, StockItem, WithId } from "@/lib/types";

const genBarcode = () => `FF${Math.floor(100000 + Math.random() * 900000)}`;

const blank = (): StockItem => ({
  date: todayISO(),
  barcode: "",
  category: "",
  product: "",
  size: "",
  sleeve: "",
  colour: "",
  qty: 1,
  purchasePrice: 0,
  salePrice: 0,
  remarks: "",
});

export function StockForm({
  data,
  open,
  onClose,
  edit,
}: {
  data: AppData;
  open: boolean;
  onClose: () => void;
  edit?: WithId<StockItem> | null;
}) {
  const { refresh } = useData();
  const toast = useToast();
  const [f, setF] = useState<StockItem>(blank());
  const [saving, setSaving] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);

  const isExistingEdit = Boolean(edit && edit.id > 0);

  useEffect(() => {
    if (open) {
      if (edit) {
        setF({ ...blank(), ...edit, barcode: edit.barcode || genBarcode() });
      } else {
        setF({ ...blank(), barcode: genBarcode() });
      }
    }
  }, [open, edit]);

  const set = (p: Partial<StockItem>) => setF((x) => ({ ...x, ...p }));
  const valid = f.category && f.product && f.size && f.qty > 0;
  const unitMargin = (Number(f.salePrice) || 0) - (Number(f.purchasePrice) || 0);

  async function save(addAnother: boolean) {
    setSaving(true);
    try {
      const row = {
        ...f,
        barcode: (f.barcode || "").trim() || genBarcode(),
        size: String(f.size),
        sleeve: isSleeveSplit(data, f.category) ? f.sleeve : "",
      };
      if (isExistingEdit && edit) await api.update("stock", edit.id, row);
      else await api.add("stock", row);
      await refresh();
      toast(isExistingEdit ? "Stock updated" : `Added ${f.qty} pcs to stock`);
      if (addAnother && !isExistingEdit) set({ size: "", qty: 1, barcode: genBarcode() });
      else onClose();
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
        title={isExistingEdit ? "Edit Stock Entry" : edit ? "Restock Product" : "Add New Stock"}
        footer={
          <div className="flex gap-2">
            {!isExistingEdit && (
              <Button variant="secondary" className="flex-1" disabled={!valid || saving} onClick={() => save(true)}>
                Save & Next Size
              </Button>
            )}
            <Button className="flex-1" disabled={!valid || saving} onClick={() => save(false)}>
              {saving ? "Saving…" : "Save Stock"}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Entry Date">
              <Input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} />
            </Field>
            <Field label="Barcode / SKU">
              <div className="flex gap-1.5">
                <Input
                  value={f.barcode || ""}
                  onChange={(e) => set({ barcode: e.target.value })}
                  placeholder="Scan or auto"
                />
                <button
                  type="button"
                  onClick={() => setScanOpen(true)}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                  title="Scan Barcode"
                  aria-label="Scan Barcode"
                >
                  <ScanLine size={18} />
                </button>
              </div>
            </Field>
          </div>

          <ItemPicker data={data} value={f} onChange={(v) => set(v)} allowQuickCreate />

          <div className="grid grid-cols-2 gap-3">
            <Field label="Quantity (pcs)">
              <Input
                type="number"
                inputMode="numeric"
                value={f.qty || ""}
                onChange={(e) => set({ qty: Number(e.target.value) })}
              />
            </Field>
            <Field label="Colour (optional)">
              <Input value={f.colour} onChange={(e) => set({ colour: e.target.value })} placeholder="e.g. Black" />
            </Field>
            <Field label="My Purchase Price / pc (₹)">
              <Input
                type="number"
                inputMode="decimal"
                value={f.purchasePrice || ""}
                placeholder="0"
                onChange={(e) => set({ purchasePrice: Number(e.target.value) })}
              />
            </Field>
            <Field label="My Selling Price / pc (₹)">
              <Input
                type="number"
                inputMode="decimal"
                value={f.salePrice || ""}
                placeholder="0"
                onChange={(e) => set({ salePrice: Number(e.target.value) })}
              />
            </Field>
          </div>

          <Field label="Remarks (optional)">
            <Input value={f.remarks} onChange={(e) => set({ remarks: e.target.value })} placeholder="Supplier / batch note" />
          </Field>

          {(f.qty > 0 && (f.purchasePrice > 0 || f.salePrice > 0)) && (
            <div className="rounded-2xl bg-zinc-50 p-3 text-xs ring-1 ring-zinc-200 dark:bg-zinc-950 dark:ring-zinc-800">
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Total Purchase Cost:</span>
                <b className="tabular text-sm">{money(f.qty * (Number(f.purchasePrice) || 0))}</b>
              </div>
              {f.salePrice > 0 && (
                <div className="mt-1 flex items-center justify-between">
                  <span className="flex items-center gap-1 text-zinc-500">
                    <Sparkles size={12} className="text-emerald-500" /> Expected Profit / pc:
                  </span>
                  <b className={`tabular text-sm ${unitMargin >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600"}`}>
                    {money(unitMargin)} ({money(unitMargin * f.qty)} total)
                  </b>
                </div>
              )}
            </div>
          )}
        </div>
      </Sheet>

      <BarcodeScannerModal
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        title="Scan Product Barcode"
        onDetected={(code) => {
          set({ barcode: code });
          toast(`Barcode set: ${code}`);
        }}
      />
    </>
  );
}
