"use client";
// Client-side data hook + save helpers used by every page.
import useSWR from "swr";
import type { AppData, Collection } from "./types";

const fetcher = async (url: string) => {
  const r = await fetch(url, { cache: "no-store" });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || "Failed to load");
  return j as AppData;
};

export function useData() {
  const { data, error, isLoading, mutate } = useSWR<AppData>("/api/bootstrap", fetcher, {
    revalidateOnFocus: true,
    keepPreviousData: true,
  });
  return { data, error, isLoading, refresh: mutate };
}

async function call(url: string, method: string, body?: unknown) {
  const r = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Save failed");
  return j;
}

export const api = {
  add: (c: Collection, item: object | object[]) => call(`/api/records/${c}`, "POST", item) as Promise<{ ids: number[] }>,
  update: (c: Collection, id: number, item: object) => call(`/api/records/${c}/${id}`, "PUT", item),
  remove: (c: Collection, id: number) => call(`/api/records/${c}/${id}`, "DELETE"),
};
