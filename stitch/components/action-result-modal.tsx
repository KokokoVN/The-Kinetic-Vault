"use client";

import * as React from "react";

type ActionButton = {
  label: string;
  onClick?: () => void;
  href?: string;
  variant?: "primary" | "secondary";
};

function ButtonRow({ buttons }: { buttons: ActionButton[] }) {
  return (
    <div className="w-full space-y-3.5">
      {buttons.map((b, idx) => {
        const cls =
          b.variant === "secondary"
            ? "flex h-12 w-full items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-6 text-base font-semibold leading-none text-slate-800 dark:text-slate-200 transition-colors hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-[0.98]"
            : "flex h-14 w-full items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 px-6 text-base font-bold leading-none text-white shadow-lg shadow-blue-600/20 transition-all duration-300 hover:brightness-110 active:scale-[0.98]";

        if (b.href) {
          return (
            <a key={`${b.label}-${idx}`} href={b.href} className={cls}>
              {b.label}
            </a>
          );
        }
        return (
          <button key={`${b.label}-${idx}`} type="button" onClick={b.onClick} className={cls}>
            {b.label}
          </button>
        );
      })}
    </div>
  );
}

export type ActionResultModalProps = {
  open: boolean;
  variant: "success" | "error";
  title: string;
  message: string;
  /** Mặc định đóng modal khi click overlay. */
  closeOnOverlayClick?: boolean;
  /** Transaction ID / mã tham chiếu (tuỳ chọn). */
  metaText?: string;
  /** Nút hành động. Nếu không truyền sẽ có nút "Đóng". */
  buttons?: ActionButton[];
  onClose: () => void;
};

export function ActionResultModal({
  open,
  variant,
  title,
  message,
  closeOnOverlayClick = true,
  metaText,
  buttons,
  onClose,
}: ActionResultModalProps) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isSuccess = variant === "success";
  const icon = isSuccess ? "check_circle" : "error";
  const glowClass = isSuccess ? "bg-emerald-500/30" : "bg-rose-500/30";
  const ringClass = isSuccess ? "border-emerald-200 dark:border-emerald-500/30" : "border-rose-200 dark:border-rose-500/30";
  const iconClass = isSuccess ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400";
  const dotClass = isSuccess ? "bg-emerald-500" : "bg-rose-500";
  const footerIcon = isSuccess ? "verified_user" : "report";

  const actionButtons: ActionButton[] =
    buttons && buttons.length > 0
      ? buttons
      : [
          {
            label: "Đóng",
            onClick: onClose,
            variant: "secondary",
          },
        ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={() => {
        if (closeOnOverlayClick) onClose();
      }}
    >
      <div
        className="relative flex w-full max-w-xl flex-col items-center overflow-hidden rounded-[2rem] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center shadow-2xl sm:p-10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative mb-9">
          <div className={`absolute inset-0 ${glowClass} scale-150 rounded-full blur-3xl opacity-40`} />
          <div
            className={`relative flex h-28 w-28 items-center justify-center rounded-full bg-white dark:bg-slate-900 shadow-inner border-4 ${ringClass}`}
          >
            <span
              className={`material-symbols-outlined ${iconClass} text-6xl`}
              style={{ fontVariationSettings: "'FILL' 1" } as React.CSSProperties}
            >
              {icon}
            </span>
          </div>
          <div className={`absolute -top-2 -right-2 h-4 w-4 rounded-full border-2 border-white dark:border-slate-900 ${dotClass}`} />
          <div className={`absolute bottom-4 -left-6 h-2 w-2 rounded-full ${dotClass} opacity-40`} />
        </div>

        <h2 className="mb-3 font-headline text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white">{title}</h2>
        <p className="mb-10 px-2 text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:px-4 sm:text-lg">{message}</p>

        <ButtonRow buttons={actionButtons} />

        {(metaText && metaText.trim()) ? (
          <div className="mt-8 w-full border-t border-slate-200 dark:border-slate-800 pt-6">
            <div className="flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              <span className="material-symbols-outlined text-[14px]">{footerIcon}</span>
              {metaText}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function SuccessModal(props: Omit<ActionResultModalProps, "variant">) {
  return <ActionResultModal {...props} variant="success" />;
}

export function ErrorModal(props: Omit<ActionResultModalProps, "variant">) {
  return <ActionResultModal {...props} variant="error" />;
}
