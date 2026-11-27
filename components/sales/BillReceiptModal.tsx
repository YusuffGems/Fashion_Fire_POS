"use client";
import { CheckCircle2, FileDown, MessageCircle, Share2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { generateClientInvoicePDF, shareBillOnWhatsApp } from "@/lib/billReceipt";
import type { Bill } from "@/lib/calc";
import { getShopProfile, money, prettyDate } from "@/lib/format";
import type { AppData } from "@/lib/types";

export function BillReceiptModal({
  data,
  bill,
  onClose,
}: {
  data: AppData;
  bill: Bill | null;
  onClose: () => void;
}) {
  if (!bill) return null;
  const shop = getShopProfile(data);
  const totalPcs = bill.items.reduce((a, b) => a + (Number(b.qty) || 0), 0);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-zinc-900">
        {/* Top confirmation bar */}
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3 dark:border-zinc-800">
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 size={20} />
            <span className="text-sm font-bold">Client Invoice #{bill.billNo}</span>
          </div>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Thermal / A5 Receipt Preview */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950">
            {/* Owner Brand Header */}
            <div className="flex items-center gap-3 border-b border-dashed border-zinc-300 pb-3 dark:border-zinc-700">
              {shop.logoDataUrl ? (
                <img
                  src={shop.logoDataUrl}
                  alt={shop.shopName}
                  className="h-12 w-12 rounded-xl object-cover ring-1 ring-zinc-200 dark:ring-zinc-700"
                />
              ) : (
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-600 text-lg font-black text-white">
                  {(shop.shopName || "FF").slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-base font-extrabold uppercase tracking-tight">{shop.shopName}</div>
                {shop.address && <div className="text-xs text-zinc-500">{shop.address}</div>}
                <div className="mt-0.5 flex flex-wrap gap-x-3 text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                  {shop.phone && <span>Mob: {shop.phone}</span>}
                  {shop.instagram && <span>Insta: {shop.instagram}</span>}
                </div>
              </div>
            </div>

            {/* Client & Bill Meta */}
            <div className="mt-3 grid grid-cols-2 gap-1 text-xs">
              <div>
                <span className="text-zinc-500">Bill No:</span> <b>#{bill.billNo}</b>
              </div>
              <div className="text-right">
                <span className="text-zinc-500">Date:</span> <b>{prettyDate(bill.date)}</b>
              </div>
              <div>
                <span className="text-zinc-500">Client:</span> <b>{bill.customer || "Walk-in"}</b>
              </div>
              <div className="text-right">
                <span className="text-zinc-500">Paid via:</span> <b>{bill.paymentMode}</b>
              </div>
              {bill.customerPhone && (
                <div className="col-span-2">
                  <span className="text-zinc-500">Client Mobile:</span> <b>{bill.customerPhone}</b>
                </div>
              )}
            </div>

            {/* Purchased Items */}
            <div className="mt-3 border-t border-dashed border-zinc-300 pt-2.5 dark:border-zinc-700">
              <div className="mb-1.5 flex justify-between text-[11px] font-semibold uppercase text-zinc-500">
                <span>Item Details</span>
                <span>Amount</span>
              </div>
              <ul className="space-y-2 text-xs">
                {bill.items.map((it, idx) => (
                  <li key={idx} className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold">
                        {idx + 1}. {it.product} · Size {it.size}
                        {it.sleeve ? ` (${it.sleeve})` : ""}
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        {it.category} · {it.qty} × {money(it.price)}
                      </div>
                    </div>
                    <div className="font-bold tabular">{money((Number(it.qty) || 0) * (Number(it.price) || 0))}</div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Grand Total */}
            <div className="mt-3 flex items-center justify-between border-t border-dashed border-zinc-300 pt-3 dark:border-zinc-700">
              <div>
                <div className="text-xs text-zinc-500">Total Quantity: {totalPcs} pcs</div>
                <div className="text-sm font-bold">OVERALL TOTAL</div>
              </div>
              <div className="text-2xl font-extrabold text-brand-600 tabular dark:text-brand-400">
                {money(bill.total)}
              </div>
            </div>

            {shop.footerNote && (
              <p className="mt-3 border-t border-zinc-200/70 pt-2 text-center text-[11px] italic text-zinc-500 dark:border-zinc-800">
                {shop.footerNote}
              </p>
            )}
          </div>
        </div>

        {/* Share & Download Action Buttons */}
        <div className="safe-bottom space-y-2 border-t border-zinc-100 p-4 dark:border-zinc-800">
          <Button
            className="w-full bg-emerald-600 hover:bg-emerald-700"
            size="lg"
            onClick={() => shareBillOnWhatsApp(bill, shop)}
          >
            <MessageCircle size={18} />
            Send Bill to Client on WhatsApp
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => generateClientInvoicePDF(bill, shop, "download")}>
              <FileDown size={16} /> Download PDF
            </Button>
            <Button variant="secondary" onClick={() => generateClientInvoicePDF(bill, shop, "share")}>
              <Share2 size={16} /> Share PDF
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
