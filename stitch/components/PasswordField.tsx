"use client";

import { useState } from "react";

type Props = {
  name?: string;
  placeholder?: string;
};

export function PasswordField({ name = "password", placeholder = "••••••••" }: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="group relative">
      <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 transition-colors group-focus-within:text-indigo-600 dark:group-focus-within:text-cyan-400">
        key
      </span>
      <input
        name={name}
        className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-3.5 pl-12 pr-12 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none transition-all focus:border-indigo-500 dark:focus:border-cyan-400 focus:ring-4 focus:ring-indigo-500/15 dark:focus:ring-cyan-500/15"
        placeholder={placeholder}
        type={visible ? "text" : "password"}
        required
      />
      <button
        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 transition-colors hover:text-slate-700 dark:hover:text-slate-200"
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
      >
        <span className="material-symbols-outlined text-[20px]">{visible ? "visibility_off" : "visibility"}</span>
      </button>
    </div>
  );
}
