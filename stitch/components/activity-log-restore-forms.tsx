"use client";

import { executeActivityRestore } from "@/lib/activity-restore-actions";
import type { RestoreButtonSpec } from "@/lib/activity-restore-logic";

export function ActivityLogRestoreForms({
  logId,
  buttons,
}: {
  logId: number;
  buttons: RestoreButtonSpec[];
}) {
  if (buttons.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      {buttons.map((b) => (
        <form key={b.intent} action={executeActivityRestore.bind(null, logId, b.intent)}>
          <button
            type="submit"
            className={
              b.variant === "primary"
                ? "rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:brightness-110"
                : "rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-2.5 text-sm font-bold text-slate-800 dark:text-slate-200 transition-colors hover:bg-slate-50 dark:hover:bg-slate-700"
            }
          >
            {b.label}
          </button>
        </form>
      ))}
    </div>
  );
}
