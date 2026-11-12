"use client";

import * as React from "react";

type KineticOption = {
  value: string;
  label: string;
  group?: string;
};

export function KineticSelect({
  name,
  value,
  options,
  placeholder,
  disabled,
  required,
}: {
  name: string;
  value?: string | null;
  options: KineticOption[];
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [selectedValue, setSelectedValue] = React.useState(String(value ?? ""));
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const hiddenRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    setSelectedValue(String(value ?? ""));
  }, [value]);

  const selected = options.find((o) => o.value === selectedValue) ?? null;

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const el = rootRef.current;
      if (!el) return;
      if (e.target instanceof Node && !el.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const grouped = React.useMemo(() => {
    const map = new Map<string, KineticOption[]>();
    for (const opt of options) {
      const key = opt.group?.trim() || "";
      const arr = map.get(key) ?? [];
      arr.push(opt);
      map.set(key, arr);
    }
    return Array.from(map.entries());
  }, [options]);

  return (
    <div ref={rootRef} className="relative">
      <input ref={hiddenRef} type="hidden" name={name} value={selectedValue} readOnly />

      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (disabled) return;
          setOpen((v) => !v);
        }}
        className={[
          "group w-full",
          "h-14 bg-white dark:bg-slate-900 border flex items-center justify-between px-5 rounded-xl",
          open
            ? "border-purple-500 ring-4 ring-purple-500/15 shadow-lg shadow-purple-500/10"
            : "border-slate-200 dark:border-slate-700",
          "cursor-pointer transition-all",
          "hover:bg-slate-50 dark:hover:bg-slate-800",
          "disabled:cursor-not-allowed disabled:opacity-60",
        ].join(" ")}
      >
        <span className={selected ? "text-slate-900 dark:text-white font-bold" : "text-slate-400 dark:text-slate-500 font-medium"}>
          {selected?.label ?? placeholder ?? "Chọn..."}
        </span>
        <span className={["material-symbols-outlined text-purple-600 dark:text-purple-400 transition-transform", open ? "rotate-180" : "", "group-hover:translate-y-0.5"].join(" ")}>
          expand_more
        </span>
      </button>

      {required ? (
        <input
          tabIndex={-1}
          aria-hidden="true"
          style={{ position: "absolute", opacity: 0, pointerEvents: "none", height: 0, width: 0 }}
          value={selectedValue}
          required
          readOnly
        />
      ) : null}

      {open ? (
        <div className="absolute left-0 top-[62px] z-50 w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 shadow-2xl shadow-purple-500/15 backdrop-blur-xl">
          <div className="p-2 max-h-72 overflow-y-auto">
            {grouped.map(([group, opts]) => (
              <div key={group || "__"} className="space-y-1">
                {group ? (
                  <div className="px-4 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">{group}</p>
                  </div>
                ) : null}
                {opts.map((opt) => {
                  const isActive = opt.value === selectedValue;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      className={[
                        "flex w-full items-center justify-between rounded-lg px-4 py-3 text-left transition-colors",
                        isActive ? "bg-purple-50 dark:bg-purple-500/15 border-l-2 border-purple-600 dark:border-purple-400" : "hover:bg-slate-50 dark:hover:bg-slate-800",
                      ].join(" ")}
                      onClick={() => {
                        setOpen(false);
                        setSelectedValue(opt.value);
                      }}
                    >
                      <span className={isActive ? "text-sm font-bold text-purple-700 dark:text-purple-300" : "text-sm font-semibold text-slate-800 dark:text-slate-200"}>
                        {opt.label}
                      </span>
                      {isActive ? (
                        <span className="material-symbols-outlined text-purple-600 dark:text-purple-400 text-lg" style={{ fontVariationSettings: "'FILL' 1" } as React.CSSProperties}>
                          check
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
