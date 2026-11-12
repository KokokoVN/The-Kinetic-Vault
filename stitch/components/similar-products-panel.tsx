"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { resolveCatalogImageUrl, type UiSimilarProduct } from "@/lib/api";

export function SimilarProductsPanel({ items }: { items: UiSimilarProduct[] }) {
  const [limit, setLimit] = useState(4);
  const visible = useMemo(() => items.slice(0, limit), [items, limit]);

  if (!items.length) return null;

  return (
    <section id="section-similar" className="scroll-mt-24 rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-6 shadow-sm backdrop-blur-xl sm:p-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="font-headline text-lg font-black text-slate-900 dark:text-white">Sản phẩm tương tự</h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Lấy từ API gợi ý tương tự của backend.</p>
        </div>
        {items.length > 4 ? (
          <button
            type="button"
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            onClick={() => setLimit((prev) => (prev >= items.length ? 4 : items.length))}
          >
            {limit >= items.length ? "Thu gọn" : "Xem thêm"}
          </button>
        ) : null}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {visible.map((row) => (
          <Link
            key={row.item.id}
            prefetch
            href={`/admin/products/${encodeURIComponent(row.item.id)}/detail`}
            className="group overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={resolveCatalogImageUrl(row.item.heroImage)} alt="" className="h-36 w-full object-cover" />
            <div className="space-y-1 p-3">
              <p className="line-clamp-2 text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">{row.item.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{row.reason ?? "Sản phẩm tương tự"}</p>
              <p className="text-sm font-black text-indigo-600 dark:text-indigo-400">{row.item.price}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
