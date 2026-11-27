"use client";
// Category → Product → Size → Sleeve picker with inline "+ New Category / Product / Size" creation!
import { Check, Plus, X } from "lucide-react";
import { useState } from "react";
import { Field, Input, Select } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { api, useData } from "@/lib/api";
import { categories, category, listItems } from "@/lib/calc";
import type { AppData } from "@/lib/types";

export interface ItemValue {
  category: string;
  product: string;
  size: string;
  sleeve: string;
}
export const emptyItem: ItemValue = { category: "", product: "", size: "", sleeve: "" };

export function ItemPicker({
  data,
  value,
  onChange,
  allowQuickCreate = true,
}: {
  data: AppData;
  value: ItemValue;
  onChange: (v: ItemValue) => void;
  allowQuickCreate?: boolean;
}) {
  const { refresh } = useData();
  const toast = useToast();
  const cat = category(data, value.category);
  const set = (p: Partial<ItemValue>) => onChange({ ...value, ...p });

  const [addingCat, setAddingCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatSizes, setNewCatSizes] = useState("S, M, L, XL");
  const [newCatSleeve, setNewCatSleeve] = useState(false);

  const [addingProd, setAddingProd] = useState(false);
  const [newProdName, setNewProdName] = useState("");

  const [addingSize, setAddingSize] = useState(false);
  const [newSizeName, setNewSizeName] = useState("");

  async function handleCreateCategory() {
    const name = newCatName.trim();
    if (!name) return toast("Enter category name", "err");
    const existing = categories(data).find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      set({ category: existing.name, product: existing.products[0] ?? "", size: "", sleeve: "" });
      setAddingCat(false);
      return;
    }
    const sizes = newCatSizes
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const maxSort = Math.max(0, ...data.categories.map((c) => c.sort || 0));
    try {
      await api.add("categories", {
        name,
        sort: maxSort + 1,
        sizes: sizes.length ? sizes : ["Free Size"],
        products: [name],
        sleeveSplit: newCatSleeve,
      });
      await refresh();
      set({ category: name, product: name, size: sizes[0] || "Free Size", sleeve: "" });
      setNewCatName("");
      setAddingCat(false);
      toast(`Category "${name}" created`);
    } catch (e) {
      toast((e as Error).message, "err");
    }
  }

  async function handleCreateProduct() {
    if (!cat) return;
    const prod = newProdName.trim();
    if (!prod) return;
    if (!cat.products.includes(prod)) {
      const { id, ...rest } = cat;
      await api.update("categories", id, { ...rest, products: [...cat.products, prod] });
      await refresh();
    }
    set({ product: prod });
    setNewProdName("");
    setAddingProd(false);
    toast(`Product "${prod}" added`);
  }

  async function handleCreateSize() {
    if (!cat) return;
    const sz = newSizeName.trim();
    if (!sz) return;
    if (!cat.sizes.includes(sz)) {
      const { id, ...rest } = cat;
      await api.update("categories", id, { ...rest, sizes: [...cat.sizes, sz] });
      await refresh();
    }
    set({ size: sz });
    setNewSizeName("");
    setAddingSize(false);
    toast(`Size "${sz}" added`);
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      {/* Category */}
      <div className="col-span-2">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Category</span>
          {allowQuickCreate && (
            <button
              type="button"
              onClick={() => setAddingCat((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              {addingCat ? <><X size={12} /> Cancel</> : <><Plus size={12} /> New Category</>}
            </button>
          )}
        </div>
        {addingCat ? (
          <div className="space-y-2 rounded-2xl bg-brand-50/70 p-3 ring-1 ring-brand-200 dark:bg-brand-950/30 dark:ring-brand-800">
            <Input
              placeholder="New category name (e.g. Hoodies, Caps)"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
            />
            <Input
              placeholder="Sizes comma-separated (e.g. S, M, L, XL)"
              value={newCatSizes}
              onChange={(e) => setNewCatSizes(e.target.value)}
            />
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={newCatSleeve}
                  onChange={(e) => setNewCatSleeve(e.target.checked)}
                  className="h-4 w-4 accent-brand-600"
                />
                Half / Full sleeve split
              </label>
              <button
                type="button"
                onClick={handleCreateCategory}
                className="inline-flex h-9 items-center gap-1 rounded-xl bg-brand-600 px-3 text-xs font-semibold text-white"
              >
                <Check size={14} /> Add Category
              </button>
            </div>
          </div>
        ) : (
          <Select
            value={value.category}
            placeholder="Choose category"
            options={categories(data).map((c) => c.name)}
            onChange={(e) =>
              set({
                category: e.target.value,
                product: category(data, e.target.value)?.products[0] ?? "",
                size: "",
                sleeve: "",
              })
            }
          />
        )}
      </div>

      {/* Product / Brand */}
      <div className="col-span-2">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Product / Brand</span>
          {allowQuickCreate && cat && (
            <button
              type="button"
              onClick={() => setAddingProd((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              {addingProd ? <><X size={12} /> Cancel</> : <><Plus size={12} /> Add Product</>}
            </button>
          )}
        </div>
        {addingProd ? (
          <div className="flex gap-2">
            <Input
              placeholder="New product / brand name"
              value={newProdName}
              onChange={(e) => setNewProdName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreateProduct()}
            />
            <button
              type="button"
              onClick={handleCreateProduct}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-600 text-white"
              aria-label="Save product"
            >
              <Check size={18} />
            </button>
          </div>
        ) : (
          <Select
            value={value.product}
            placeholder="Choose product"
            options={cat?.products ?? []}
            disabled={!cat}
            onChange={(e) => set({ product: e.target.value })}
          />
        )}
      </div>

      {/* Size */}
      <div className={cat?.sleeveSplit ? "" : "col-span-2"}>
        <div className="mb-1 flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Size</span>
          {allowQuickCreate && cat && (
            <button
              type="button"
              onClick={() => setAddingSize((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              {addingSize ? <><X size={12} /> Cancel</> : <><Plus size={12} /> Size</>}
            </button>
          )}
        </div>
        {addingSize ? (
          <div className="flex gap-2">
            <Input
              placeholder="e.g. XXL or 44"
              value={newSizeName}
              onChange={(e) => setNewSizeName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreateSize()}
            />
            <button
              type="button"
              onClick={handleCreateSize}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-600 text-white"
              aria-label="Save size"
            >
              <Check size={18} />
            </button>
          </div>
        ) : cat && cat.sizes.length <= 10 ? (
          <div className="flex flex-wrap gap-1.5">
            {cat.sizes.map((s) => (
              <button
                type="button"
                key={s}
                onClick={() => set({ size: s })}
                className={`h-10 min-w-[44px] rounded-xl px-2.5 text-sm font-semibold ring-1 ${
                  value.size === s
                    ? "bg-brand-600 text-white ring-brand-600"
                    : "ring-zinc-200 dark:ring-zinc-700"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        ) : (
          <Select
            value={value.size}
            placeholder="Size"
            options={cat?.sizes ?? []}
            disabled={!cat}
            onChange={(e) => set({ size: e.target.value })}
          />
        )}
      </div>

      {/* Sleeve */}
      {cat?.sleeveSplit && (
        <Field label="Sleeve">
          <Select
            value={value.sleeve}
            placeholder="Any / not set"
            options={listItems(data, "sleeve").filter((s) => !/not applicable/i.test(s))}
            onChange={(e) => set({ sleeve: e.target.value })}
          />
        </Field>
      )}
    </div>
  );
}
