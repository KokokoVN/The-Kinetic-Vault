"use client";

import { useEffect, useState } from "react";

type VariantImageUploadFieldProps = {
  name?: string;
  initialSrc?: string;
  className?: string;
};

export function VariantImageUploadField({
  name = "variantImageFile",
  initialSrc = "",
  className = "",
}: VariantImageUploadFieldProps) {
  const [previewUrl, setPreviewUrl] = useState("");
  const [fileName, setFileName] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const showSrc = previewUrl || initialSrc;
  const showName = previewUrl ? fileName : "";

  return (
    <div className="space-y-2">
      <input
        name={name}
        type="file"
        accept="image/*"
        className={className}
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          if (previewUrl) URL.revokeObjectURL(previewUrl);
          if (file) {
            setPreviewUrl(URL.createObjectURL(file));
            setFileName(file.name);
          } else {
            setPreviewUrl("");
            setFileName("");
          }
        }}
      />
      <div className="flex items-center gap-2">
        {showSrc ? (
          <img
            src={showSrc}
            alt={showName || "variant-preview"}
            className="h-12 w-12 rounded-lg object-cover ring-1 ring-slate-200 dark:ring-slate-700"
          />
        ) : (
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400">
            <span className="material-symbols-outlined">image</span>
          </div>
        )}
        {previewUrl ? (
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Đang xem trước: <span className="font-medium text-slate-800 dark:text-slate-200">{fileName}</span>
          </p>
        ) : (
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {initialSrc ? "Đang có ảnh. Chọn file mới để thay." : "Chưa có ảnh. Chọn file để thêm."}
          </p>
        )}
      </div>
    </div>
  );
}
