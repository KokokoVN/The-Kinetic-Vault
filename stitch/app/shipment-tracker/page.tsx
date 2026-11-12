import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { StorefrontLayout } from "@/components/storefront-layout";
import { PhoneLast4Inputs } from "@/components/phone-last4-inputs";
import { lookupShipmentByMvd } from "@/lib/api";
import { getUsernameFromAccessToken } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Theo Dõi Đơn Hàng — The Kinetic Vault",
};

function asMoney(value?: number | null): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return "—";
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);
}

function asDate(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("vi-VN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

function statusStep(status?: string | null): number {
  const s = String(status ?? "").toUpperCase();
  if (s === "DELIVERED") return 4;
  if (s === "SHIPPED") return 3;
  if (s === "PROCESSING" || s === "CONFIRMED" || s === "PAID") return 2;
  return 1;
}

export default async function ShipmentTrackerPage({
  searchParams,
}: {
  searchParams?: Promise<{ mvd?: string; phoneLast4?: string; d1?: string; d2?: string; d3?: string; d4?: string }>;
}) {
  const jar = await cookies();
  const token = jar.get("accessToken")?.value ?? "";
  const isLoggedIn = Boolean(token);
  const username = getUsernameFromAccessToken(token);
  const sp = searchParams ? await searchParams : undefined;
  const mvd = String(sp?.mvd ?? "").trim().toUpperCase();
  const mergedDigits = `${sp?.d1 ?? ""}${sp?.d2 ?? ""}${sp?.d3 ?? ""}${sp?.d4 ?? ""}`.replace(/\D/g, "").slice(0, 4);
  const phoneLast4 = String(sp?.phoneLast4 ?? mergedDigits).replace(/\D/g, "").slice(-4);
  const digits = phoneLast4.padEnd(4, " ").slice(0, 4).split("");

  let tracked: Awaited<ReturnType<typeof lookupShipmentByMvd>> = null;
  let errorMessage = "";
  if (mvd || phoneLast4) {
    if (!mvd || phoneLast4.length !== 4) {
      errorMessage = "Vui lòng nhập đúng Mã vận đơn và đủ 4 số cuối điện thoại.";
    } else {
      try {
        tracked = await lookupShipmentByMvd(mvd, phoneLast4);
        if (!tracked) {
          errorMessage = "Không tìm thấy vận đơn phù hợp.";
        }
      } catch (e) {
        errorMessage = e instanceof Error ? e.message : "Không tra cứu được vận đơn.";
      }
    }
  }
  const activeStep = statusStep(tracked?.status);

  async function lookupAction(formData: FormData) {
    "use server";
    const mvdInput = String(formData.get("mvd") ?? "").trim().toUpperCase();
    const d1 = String(formData.get("d1") ?? "").replace(/\D/g, "").slice(0, 1);
    const d2 = String(formData.get("d2") ?? "").replace(/\D/g, "").slice(0, 1);
    const d3 = String(formData.get("d3") ?? "").replace(/\D/g, "").slice(0, 1);
    const d4 = String(formData.get("d4") ?? "").replace(/\D/g, "").slice(0, 1);
    const p4 = `${d1}${d2}${d3}${d4}`;
    redirect(`/shipment-tracker?mvd=${encodeURIComponent(mvdInput)}&phoneLast4=${encodeURIComponent(p4)}`);
  }

  return (
    <StorefrontLayout isLoggedIn={isLoggedIn} username={username} activeMenu="orders">
      <div className="relative min-h-[80vh] overflow-hidden pb-20">
        {/* Ambient Glows */}
        <div className="pointer-events-none absolute -top-24 left-1/4 h-[420px] w-[420px] rounded-full bg-indigo-500/10 dark:bg-indigo-500/5 blur-[120px]" />
        <div className="pointer-events-none absolute top-40 right-1/4 h-[380px] w-[380px] rounded-full bg-cyan-500/10 dark:bg-cyan-500/5 blur-[120px]" />

        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 py-8">
          <header className="mb-10 text-center">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/80 dark:bg-indigo-500/10 px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.2em] text-indigo-700 dark:text-indigo-300 backdrop-blur-md">
              <span className="material-symbols-outlined text-[15px]">local_shipping</span>
              Tra cứu lộ trình thời gian thực
            </div>
            <h1 className="font-headline text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white mb-3">
              Theo Dõi Vận Đơn
            </h1>
            <p className="mx-auto max-w-md text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
              Nhập mã vận đơn (MVD) và 4 số cuối điện thoại nhận hàng để kiểm tra tiến độ giao hàng chi tiết.
            </p>
          </header>

          {/* Lookup Card */}
          <div className="mb-10 rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 p-6 sm:p-10 shadow-xl backdrop-blur-2xl">
            <form action={lookupAction} className="grid grid-cols-1 items-end gap-6 md:grid-cols-12">
              <div className="space-y-2 md:col-span-6">
                <label className="block px-1 text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  Mã vận đơn (MVD)
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">
                    qr_code_scanner
                  </span>
                  <input
                    name="mvd"
                    defaultValue={mvd}
                    className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-zinc-900/80 py-3.5 pl-12 pr-4 font-mono text-sm font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none transition-all focus:border-indigo-500 dark:focus:border-cyan-400 focus:bg-white dark:focus:bg-zinc-900 focus:ring-4 focus:ring-indigo-500/15"
                    placeholder="VD: MVD9E22C08A5F"
                    type="text"
                  />
                </div>
              </div>
              <div className="space-y-2 md:col-span-4">
                <label className="block px-1 text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  4 số cuối điện thoại
                </label>
                <PhoneLast4Inputs defaultDigits={[digits[0]?.trim() ?? "", digits[1]?.trim() ?? "", digits[2]?.trim() ?? "", digits[3]?.trim() ?? ""]} />
              </div>
              <div className="md:col-span-2">
                <button
                  className="flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 font-headline text-sm font-black text-white shadow-lg shadow-indigo-500/25 transition-all hover:scale-[1.02] active:scale-95"
                  type="submit"
                >
                  <span>Tra cứu</span>
                  <span className="material-symbols-outlined text-lg">arrow_forward</span>
                </button>
              </div>
            </form>
            {errorMessage ? (
              <div className="mt-5 flex items-center gap-2.5 rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs font-bold text-rose-700 dark:text-rose-300">
                <span className="material-symbols-outlined text-[18px]">error</span>
                <span>{errorMessage}</span>
              </div>
            ) : null}
          </div>

          {tracked ? (
            <div className="space-y-8">
              {/* Timeline Card */}
              <div className="relative overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 p-6 sm:p-10 shadow-xl backdrop-blur-2xl">
                <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="mb-1 block text-[11px] font-black uppercase tracking-widest text-indigo-600 dark:text-cyan-400">
                      Trạng thái hiện tại
                    </span>
                    <h2 className="font-headline text-2xl sm:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-3">
                      {tracked.status ?? "CREATED"}
                      <span className="inline-block h-3 w-3 animate-ping rounded-full bg-indigo-500 dark:bg-cyan-400" />
                    </h2>
                  </div>
                  <div className="text-right">
                    <span className="mb-1 block text-xs font-bold text-slate-400 dark:text-slate-500">Dự kiến giao hàng</span>
                    <span className="font-headline text-lg font-black text-slate-900 dark:text-white">
                      {asDate(tracked.estimatedDeliveryDate)}
                    </span>
                  </div>
                </div>

                <div className="relative py-4">
                  <div className="absolute left-0 top-1/2 h-1.5 w-full -translate-y-1/2 rounded-full bg-slate-100 dark:bg-zinc-800" />
                  <div
                    className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-400 transition-all duration-500"
                    style={{ width: `${Math.max(12, ((activeStep - 1) / 3) * 100)}%` }}
                  />
                  <div className="relative z-10 flex justify-between">
                    {[
                      { step: 1, icon: "receipt_long", label: "Đã tạo đơn", sub: asDate(tracked.orderedDate) },
                      { step: 2, icon: "inventory_2", label: "Đang xử lý", sub: "Xác nhận & đóng gói" },
                      { step: 3, icon: "local_shipping", label: "Đang vận chuyển", sub: tracked.mvd ?? mvd },
                      { step: 4, icon: "home_pin", label: "Đã giao", sub: "Hoàn tất" },
                    ].map((s) => {
                      const done = activeStep >= s.step;
                      return (
                        <div key={s.step} className="flex flex-col items-center">
                          <div
                            className={`mb-3 flex h-11 w-11 items-center justify-center rounded-full transition-all ${
                              done
                                ? "bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white shadow-lg shadow-indigo-500/30 ring-4 ring-white dark:ring-zinc-950"
                                : "bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 ring-4 ring-white dark:ring-zinc-950"
                            }`}
                          >
                            <span className="material-symbols-outlined text-lg">{s.icon}</span>
                          </div>
                          <span className={`font-headline text-xs font-black ${done ? "text-slate-900 dark:text-white" : "text-slate-400 dark:text-slate-600"}`}>
                            {s.label}
                          </span>
                          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">{s.sub}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Detail Bento Grid */}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <div className="rounded-[2rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 p-6 sm:p-8 shadow-sm backdrop-blur-xl md:col-span-2">
                  <h3 className="mb-6 flex items-center gap-2 font-headline text-lg font-black text-slate-900 dark:text-white">
                    <span className="material-symbols-outlined text-indigo-600 dark:text-cyan-400">info</span>
                    Thông tin vận đơn
                  </h3>
                  <div className="grid grid-cols-2 gap-y-6 text-sm">
                    <div>
                      <p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Mã vận đơn</p>
                      <p className="font-mono font-black text-indigo-600 dark:text-cyan-400">{tracked.mvd ?? mvd}</p>
                    </div>
                    <div>
                      <p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Tổng thanh toán</p>
                      <p className="font-black text-slate-900 dark:text-white">{asMoney(tracked.total)}</p>
                    </div>
                    <div>
                      <p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Phương thức TT</p>
                      <p className="font-bold text-slate-700 dark:text-slate-300">{tracked.paymentMethod ?? "—"}</p>
                    </div>
                    <div>
                      <p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Địa chỉ giao</p>
                      <p className="font-medium text-slate-700 dark:text-slate-300">{tracked.shippingAddress ?? "—"}</p>
                    </div>
                  </div>
                  <div className="mt-6 border-t border-slate-100 dark:border-white/10 pt-5">
                    <p className="mb-3 text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">
                      Sản phẩm trong đơn
                    </p>
                    <div className="space-y-2.5 text-sm">
                      {(tracked.items ?? []).map((it: any, idx: number) => (
                        <div
                          key={`${it.id ?? idx}`}
                          className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-zinc-900/70 border border-slate-200/60 dark:border-white/5 px-3.5 py-2.5"
                        >
                          <span className="truncate pr-3 font-bold text-slate-800 dark:text-slate-200">
                            {it.product?.productName ?? `Sản phẩm #${it.productId ?? "—"}`} × {Number(it.quantity ?? 1)}
                          </span>
                          <span className="font-mono font-black text-indigo-600 dark:text-cyan-400">{asMoney(it.subTotal)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-[2rem] border border-slate-200/80 dark:border-white/10 bg-gradient-to-br from-indigo-50/70 via-white to-cyan-50/50 dark:from-indigo-950/30 dark:via-zinc-950 dark:to-cyan-950/20 p-6 sm:p-8 shadow-sm backdrop-blur-xl">
                  <div>
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-cyan-400 border border-indigo-500/20">
                      <span className="material-symbols-outlined">verified_user</span>
                    </div>
                    <h4 className="mb-2 font-headline text-base font-black text-slate-900 dark:text-white">
                      Xác thực 2 lớp MVD + SĐT
                    </h4>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      Dữ liệu chỉ hiển thị khi khớp đồng thời mã vận đơn và 4 số cuối số điện thoại nhận hàng để bảo vệ quyền riêng tư của khách hàng.
                    </p>
                  </div>
                  <Link
                    href="/my-orders"
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900 py-3 font-headline text-xs font-black text-indigo-600 dark:text-cyan-400 shadow-sm transition-all hover:bg-indigo-50 dark:hover:bg-zinc-800"
                  >
                    <span>Xem lịch sử đơn hàng</span>
                    <span className="material-symbols-outlined text-sm">open_in_new</span>
                  </Link>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </StorefrontLayout>
  );
}
