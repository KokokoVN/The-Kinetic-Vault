"use client";

import { useEffect, useState } from "react";

type VariantRow = {
  id: string;
  size: string;
  color: string;
  price: string;
  previewUrl: string;
  fileName: string;
};

type VariantMultiFormProps = {
  productId: string;
  action: (formData: FormData) => void | Promise<void>;
  existingVariants?: Array<{ size?: string | null; color?: string | null }>;
};

function createRow(seed: number): VariantRow {
  return {
    id: `variant-${seed}`,
    size: "",
    color: "",
    price: "",
    previewUrl: "",
    fileName: "",
  };
}

function keyOf(size: string, color: string): string {
  return `${size.trim().toLowerCase()}::${color.trim().toLowerCase()}`;
}

export function VariantMultiForm({ productId, action, existingVariants = [] }: VariantMultiFormProps) {
  const [rows, setRows] = useState<VariantRow[]>([createRow(1)]);
  const [error, setError] = useState("");
  const existingSet = new Set(
    existingVariants
      .map((v) => keyOf(v.size ?? "", v.color ?? ""))
      .filter((k) => k !== "::"),
  );

  useEffect(() => {
    return () => {
      rows.forEach((r) => {
        if (r.previewUrl) URL.revokeObjectURL(r.previewUrl);
      });
    };
  }, [rows]);

  const rowDuplicateReasons = rows.map((row, idx) => {
    const s = row.size.trim();
    const c = row.color.trim();
    if (!s || !c) return "";
    const k = keyOf(s, c);
    if (existingSet.has(k)) {
      return "Biến thể này đã tồn tại trong hệ thống.";
    }
    for (let i = 0; i < rows.length; i += 1) {
      if (i === idx) continue;
      const other = rows[i];
      if (!other.size.trim() || !other.color.trim()) continue;
      if (keyOf(other.size, other.color) === k) {
        return "Biến thể này bị trùng với dòng khác trong form.";
      }
    }
    return "";
  });

  return (
    <form
      action={action}
      className="grid gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-4"
      onSubmit={(e) => {
        for (let i = 0; i < rows.length; i += 1) {
          const r = rows[i];
          const isEmpty = !r.size.trim() && !r.color.trim() && !r.price.trim();
          if (isEmpty) continue;
          if (rowDuplicateReasons[i]) {
            e.preventDefault();
            setError(`Dòng biến thể ${i + 1} bị trùng.`);
            return;
          }
          if (!r.size.trim() || !r.color.trim() || !r.price.trim()) {
            e.preventDefault();
            setError(`Dòng biến thể ${i + 1} chưa nhập đủ Size/Màu/Giá.`);
            return;
          }
          if (Number(r.price) <= 0 || Number.isNaN(Number(r.price))) {
            e.preventDefault();
            setError(`Giá ở dòng ${i + 1} không hợp lệ.`);
            return;
          }
        }
        setError("");
      }}
    >
      <input type="hidden" name="_productId" value={productId} />

      {rows.map((row, idx) => (
        <div key={row.id} className="grid gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3">
          <div className="grid gap-2 md:grid-cols-3">
            <input
              name="size"
              value={row.size}
              onChange={(e) => {
                const next = rows.slice();
                next[idx] = { ...next[idx], size: e.currentTarget.value };
                setRows(next);
              }}
              placeholder="Size"
              className={[
                "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500",
                rowDuplicateReasons[idx] ? "ring-2 ring-rose-400" : "",
              ].join(" ")}
            />
            <input
              name="color"
              value={row.color}
              onChange={(e) => {
                const next = rows.slice();
                next[idx] = { ...next[idx], color: e.currentTarget.value };
                setRows(next);
              }}
              placeholder="Màu"
              className={[
                "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500",
                rowDuplicateReasons[idx] ? "ring-2 ring-rose-400" : "",
              ].join(" ")}
            />
            <input
              name="variantPrice"
              type="number"
              min={1}
              step={1}
              value={row.price}
              onChange={(e) => {
                const next = rows.slice();
                next[idx] = { ...next[idx], price: e.currentTarget.value };
                setRows(next);
              }}
              placeholder="Giá (VND)"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
            />
          </div>
          {rowDuplicateReasons[idx] ? (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">Đã trùng: {rowDuplicateReasons[idx]}</p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setRows((prev) => [...prev, createRow(prev.length + 1)])}
              className="min-w-[88px] flex-1 whitespace-nowrap rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-3 py-2 text-sm font-bold text-slate-700 dark:text-slate-200 transition-colors hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              + Dòng
            </button>
            <button
              type="button"
              onClick={() => {
                if (rows.length <= 1) return;
                const target = rows[idx];
                if (target.previewUrl) URL.revokeObjectURL(target.previewUrl);
                setRows((prev) => prev.filter((_, i) => i !== idx));
              }}
              disabled={rows.length <= 1}
              className="min-w-[88px] flex-1 whitespace-nowrap rounded-lg bg-rose-50 dark:bg-rose-500/15 px-3 py-2 text-sm font-bold text-rose-700 dark:text-rose-300 transition-colors hover:bg-rose-100 dark:hover:bg-rose-500/25 disabled:opacity-50"
            >
              Xóa
            </button>
          </div>

          <div className="grid gap-2 md:grid-cols-[1fr_auto]">
            <input
              name="variantImageFile"
              type="file"
              accept="image/*"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
              onChange={(e) => {
                const file = e.currentTarget.files?.[0];
                const next = rows.slice();
                if (next[idx].previewUrl) {
                  URL.revokeObjectURL(next[idx].previewUrl);
                }
                if (file) {
                  next[idx] = {
                    ...next[idx],
                    previewUrl: URL.createObjectURL(file),
                    fileName: file.name,
                  };
                } else {
                  next[idx] = { ...next[idx], previewUrl: "", fileName: "" };
                }
                setRows(next);
              }}
            />
            {row.previewUrl ? (
              <div className="flex items-center gap-2">
                <img src={row.previewUrl} alt={row.fileName || `preview-${idx + 1}`} className="h-14 w-14 rounded-lg object-cover" />
                <span className="max-w-40 truncate text-xs text-slate-600 dark:text-slate-300">{row.fileName}</span>
              </div>
            ) : (
              <span className="self-center text-xs text-slate-400">Chưa chọn ảnh</span>
            )}
          </div>
        </div>
      ))}

      {error ? <p className="text-sm font-medium text-rose-600 dark:text-rose-400">{error}</p> : null}

      <button type="submit" className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-500/20 transition-all hover:brightness-110 md:w-52">
        Thêm biến thể
      </button>
    </form>
  );
}
