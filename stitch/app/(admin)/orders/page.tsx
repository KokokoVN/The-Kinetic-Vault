import Link from "next/link";
import { getAdminSession } from "@/lib/auth-server";
import { searchAdminOrdersPage, type AdminOrder } from "@/lib/api";
import { orderStatusTone, viAdminOrderPipelineLabel } from "@/lib/order-status";
import { SoftNavigateForm } from "@/components/soft-navigate-form";
import { OrderExportButton } from "@/components/order-export-button";

export const dynamic = "force-dynamic";

function asMoneyVnd(raw?: number | string | null): string {
  const n = Number(raw ?? 0);
  if (!Number.isFinite(n)) return "0 ₫";
  return `${n.toLocaleString("vi-VN")} ₫`;
}

function asOrderDate(raw?: string | number[] | null): string {
  if (!raw) return "—";
  if (typeof raw === "string") {
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? raw : d.toLocaleDateString("vi-VN");
  }
  if (Array.isArray(raw) && raw.length >= 3) {
    const y = Number(raw[0]);
    const m = Number(raw[1]);
    const d = Number(raw[2]);
    if (![y, m, d].every((v) => Number.isFinite(v))) return "—";
    return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
  }
  return "—";
}

function clampInt(raw: unknown, fallback: number, min: number, max: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

function buildHref(basePath: string, qs: Record<string, string | number | null | undefined>): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(qs)) {
    if (v == null) continue;
    const s = String(v).trim();
    if (!s) continue;
    params.set(k, s);
  }
  const suffix = params.toString();
  return suffix ? `${basePath}?${suffix}` : basePath;
}

export default async function OrdersPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getAdminSession();
  const canWrite = session.canMutateCatalog;
  const sp = (await searchParams) ?? {};

  const q = Array.isArray(sp.q) ? sp.q[0] : sp.q;
  const status = Array.isArray(sp.status) ? sp.status[0] : sp.status;
  const paymentStatus = Array.isArray(sp.paymentStatus) ? sp.paymentStatus[0] : sp.paymentStatus;
  const startDate = Array.isArray(sp.startDate) ? sp.startDate[0] : sp.startDate;
  const endDate = Array.isArray(sp.endDate) ? sp.endDate[0] : sp.endDate;
  const page = clampInt(Array.isArray(sp.page) ? sp.page[0] : sp.page, 0, 0, 10_000);
  const size = clampInt(Array.isArray(sp.size) ? sp.size[0] : sp.size, 20, 5, 200);

  const result = await searchAdminOrdersPage({
    accessToken: session.token,
    q: q?.trim() || null,
    status: status?.trim() || null,
    paymentStatus: paymentStatus?.trim() || null,
    startDate: startDate?.trim() || null,
    endDate: endDate?.trim() || null,
    page,
    size,
  });
  const orders = result.items;

  const pending = orders.filter((o) =>
    String(o.status ?? "").toUpperCase().includes("PAYMENT_EXPECTED") ||
    String(o.status ?? "").toUpperCase().includes("PROCESSING") ||
    String(o.status ?? "").toUpperCase() === "CREATED"
  ).length;

  const shipping = orders.filter((o) =>
    String(o.status ?? "").toUpperCase().includes("SHIPPED") ||
    String(o.status ?? "").toUpperCase().includes("OUT_FOR_DELIVERY")
  ).length;

  const delivered = orders.filter((o) =>
    String(o.status ?? "").toUpperCase().includes("DELIVERED")
  ).length;

  return (
    <div className="space-y-8 pb-16 text-slate-800 dark:text-zinc-100 animate-in fade-in slide-in-from-bottom-3 duration-300">
      
      {/* ==================== HERO HEADER CARD ==================== */}
      <section className="relative overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-[#0b0f19]/85 p-6 sm:p-10 shadow-sm dark:shadow-2xl backdrop-blur-2xl transition-colors">
        {/* Ambient Glowing Orbs */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-indigo-500/15 dark:bg-cyan-500/20 blur-[100px]" />
          <div className="absolute -right-20 -bottom-20 h-72 w-72 rounded-full bg-blue-500/15 dark:bg-indigo-600/20 blur-[100px]" />
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 dark:border-cyan-500/30 bg-indigo-50/80 dark:bg-cyan-950/40 px-3.5 py-1 text-[11px] font-black uppercase tracking-[0.2em] text-indigo-700 dark:text-cyan-300 backdrop-blur-md shadow-xs">
                <span className="material-symbols-outlined text-[15px] material-filled">shopping_cart</span>
                Order Pipeline
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/80 dark:bg-emerald-950/40 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                </span>
                Hệ thống thời gian thực
              </span>
            </div>

            <h1 className="mt-3.5 font-headline text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white drop-shadow-xs">
              Quản Lý Đơn Hàng
            </h1>
            <p className="mt-2 max-w-2xl text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium leading-relaxed">
              Kiểm soát toàn diện vòng đời đơn hàng, xác thực cổng thanh toán, cập nhật trạng thái vận đơn và đối soát doanh thu tự động.
            </p>
          </div>

          {/* Quick Metrics Fleet */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-4 py-3 shadow-xs backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 shadow-xs">
                <span className="material-symbols-outlined text-[22px]">pending_actions</span>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">Chờ xử lý</p>
                <p className="font-headline text-2xl font-black text-amber-600 dark:text-amber-400">{pending}</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-4 py-3 shadow-xs backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 shadow-xs">
                <span className="material-symbols-outlined text-[22px]">local_shipping</span>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">Đang giao</p>
                <p className="font-headline text-2xl font-black text-cyan-600 dark:text-cyan-400">{shipping}</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-4 py-3 shadow-xs backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shadow-xs">
                <span className="material-symbols-outlined text-[22px]">task_alt</span>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">Hoàn tất</p>
                <p className="font-headline text-2xl font-black text-emerald-600 dark:text-emerald-400">{delivered}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {!canWrite && (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 text-amber-800 dark:text-amber-200 shadow-sm backdrop-blur-md">
          <span className="material-symbols-outlined text-amber-600 dark:text-amber-400">lock</span>
          <p className="text-xs sm:text-sm font-semibold">
            Tài khoản hiện đang ở chế độ <strong>chỉ xem (Read-only)</strong>, không thể cập nhật trực tiếp tiến trình đơn hàng.
          </p>
        </div>
      )}

      {/* ==================== FILTER COMMAND CENTER ==================== */}
      <section className="relative overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-[#0b0f19]/85 p-6 sm:p-8 shadow-sm dark:shadow-2xl backdrop-blur-2xl">
        <SoftNavigateForm className="relative z-10 grid gap-4 md:grid-cols-12" actionPath="/admin/orders">
          {/* Query search */}
          <div className="md:col-span-4">
            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">
              Tra cứu đơn hàng
            </label>
            <div className="relative mt-2">
              <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-slate-400 dark:text-zinc-500">
                <span className="material-symbols-outlined text-[20px]">search</span>
              </span>
              <input
                name="q"
                defaultValue={q ?? ""}
                placeholder="Mã đơn, tên khách hàng, SĐT..."
                className="h-12 w-full rounded-2xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04] pl-11 pr-4 text-xs font-semibold text-slate-900 dark:text-white outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-indigo-500/80 focus:bg-white dark:focus:bg-[#0f1424] focus:shadow-[0_0_20px_rgba(99,102,241,0.2)]"
              />
            </div>
          </div>
          
          {/* Pipeline status */}
          <div className="md:col-span-4">
            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">
              Tiến trình xử lý
            </label>
            <div className="group relative mt-2">
              <select
                name="status"
                defaultValue={status ?? ""}
                className="h-12 w-full appearance-none rounded-2xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04] px-4 pr-10 text-xs font-semibold text-slate-900 dark:text-white outline-none transition-all hover:bg-slate-100/80 dark:hover:bg-white/[0.06] focus:border-indigo-500/80 focus:bg-white dark:focus:bg-[#0f1424] focus:shadow-[0_0_20px_rgba(99,102,241,0.2)]"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="CREATED">{viAdminOrderPipelineLabel("CREATED")}</option>
                <option value="CONFIRMED">{viAdminOrderPipelineLabel("CONFIRMED")}</option>
                <option value="PAYMENT_EXPECTED">{viAdminOrderPipelineLabel("PAYMENT_EXPECTED")}</option>
                <option value="PAID">{viAdminOrderPipelineLabel("PAID")}</option>
                <option value="PROCESSING">{viAdminOrderPipelineLabel("PROCESSING")}</option>
                <option value="PACKING">{viAdminOrderPipelineLabel("PACKING")}</option>
                <option value="READY_TO_SHIP">{viAdminOrderPipelineLabel("READY_TO_SHIP")}</option>
                <option value="SHIPPED">{viAdminOrderPipelineLabel("SHIPPED")}</option>
                <option value="OUT_FOR_DELIVERY">{viAdminOrderPipelineLabel("OUT_FOR_DELIVERY")}</option>
                <option value="DELIVERED">{viAdminOrderPipelineLabel("DELIVERED")}</option>
                <option value="CANCELLED">{viAdminOrderPipelineLabel("CANCELLED")}</option>
              </select>
              <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-slate-400 dark:text-zinc-500 transition-transform group-hover:translate-y-0.5">
                <span className="material-symbols-outlined text-[20px]">keyboard_arrow_down</span>
              </span>
            </div>
          </div>

          {/* Payment Status */}
          <div className="md:col-span-4">
            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">
              Trạng thái thanh toán
            </label>
            <div className="group relative mt-2">
              <select
                name="paymentStatus"
                defaultValue={paymentStatus ?? ""}
                className="h-12 w-full appearance-none rounded-2xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04] px-4 pr-10 text-xs font-semibold text-slate-900 dark:text-white outline-none transition-all hover:bg-slate-100/80 dark:hover:bg-white/[0.06] focus:border-indigo-500/80 focus:bg-white dark:focus:bg-[#0f1424] focus:shadow-[0_0_20px_rgba(99,102,241,0.2)]"
              >
                <option value="">Tất cả thanh toán</option>
                <option value="PENDING">⏳ Chờ thanh toán</option>
                <option value="PAID">✅ Đã thanh toán</option>
                <option value="FAILED">❌ Thanh toán lỗi</option>
                <option value="REFUNDED">💸 Đã hoàn tiền</option>
              </select>
              <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-slate-400 dark:text-zinc-500 transition-transform group-hover:translate-y-0.5">
                <span className="material-symbols-outlined text-[20px]">keyboard_arrow_down</span>
              </span>
            </div>
          </div>

          {/* Date range */}
          <div className="md:col-span-6 lg:col-span-3">
            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">
              Từ ngày
            </label>
            <div className="relative mt-2">
              <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-slate-400 dark:text-zinc-500">
                <span className="material-symbols-outlined text-[18px]">calendar_today</span>
              </span>
              <input
                type="date"
                name="startDate"
                defaultValue={startDate ?? ""}
                className="h-12 w-full rounded-2xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04] pl-11 pr-4 text-xs font-semibold text-slate-900 dark:text-white outline-none transition-all focus:border-indigo-500/80 focus:bg-white dark:focus:bg-[#0f1424] focus:shadow-[0_0_20px_rgba(99,102,241,0.2)]"
              />
            </div>
          </div>

          <div className="md:col-span-6 lg:col-span-3">
            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">
              Đến ngày
            </label>
            <div className="relative mt-2">
              <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-slate-400 dark:text-zinc-500">
                <span className="material-symbols-outlined text-[18px]">calendar_today</span>
              </span>
              <input
                type="date"
                name="endDate"
                defaultValue={endDate ?? ""}
                className="h-12 w-full rounded-2xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04] pl-11 pr-4 text-xs font-semibold text-slate-900 dark:text-white outline-none transition-all focus:border-indigo-500/80 focus:bg-white dark:focus:bg-[#0f1424] focus:shadow-[0_0_20px_rgba(99,102,241,0.2)]"
              />
            </div>
          </div>

          <input type="hidden" name="page" value="0" />
          <input type="hidden" name="size" value={String(size)} />

          {/* Action buttons */}
          <div className="mt-2 flex flex-wrap items-center gap-3 md:col-span-12">
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 px-6 text-xs font-black text-white shadow-[0_4px_18px_rgba(99,102,241,0.38)] ring-1 ring-white/30 transition-all hover:scale-[1.02] hover:shadow-[0_6px_25px_rgba(99,102,241,0.55)] active:scale-95"
            >
              <span className="material-symbols-outlined text-[18px]">filter_alt</span>
              Lọc Dữ Liệu
            </button>

            <Link
              href="/admin/orders"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] px-5 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">restart_alt</span>
              Đặt lại
            </Link>

            <OrderExportButton
              status={status}
              paymentStatus={paymentStatus}
              q={q}
              startDate={startDate}
              endDate={endDate}
              accessToken={session.token}
            />

            <div className="ml-auto hidden items-center gap-2 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] px-4 py-2 sm:flex">
              <span className="material-symbols-outlined text-slate-400 dark:text-zinc-500 text-sm">database</span>
              <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">Tổng cộng:</span>
              <span className="font-headline text-sm font-black text-indigo-600 dark:text-cyan-400">
                {result.totalItems.toLocaleString("vi-VN")} đơn
              </span>
            </div>
          </div>
        </SoftNavigateForm>
      </section>

      {/* ==================== DATA TABLE ==================== */}
      <section className="overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#0b0f19]/90 shadow-sm dark:shadow-2xl backdrop-blur-2xl transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 dark:border-white/[0.06] bg-slate-50/80 dark:bg-white/[0.02]">
                <th className="whitespace-nowrap px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-zinc-500">Mã đơn hàng</th>
                <th className="whitespace-nowrap px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-zinc-500">Khách hàng</th>
                <th className="whitespace-nowrap px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-zinc-500">Tiến trình</th>
                <th className="whitespace-nowrap px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-zinc-500">Thanh toán</th>
                <th className="whitespace-nowrap px-6 py-4 text-right text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-zinc-500">Tổng tiền</th>
                <th className="whitespace-nowrap px-6 py-4 text-center text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-zinc-500">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
              {orders.map((o: AdminOrder) => {
                const isPaid = String(o.paymentStatus).toUpperCase() === "PAID";
                return (
                  <tr
                    key={String(o.id)}
                    className="group relative transition-all duration-200 hover:bg-slate-50/80 dark:hover:bg-white/[0.03]"
                  >
                    {/* Code & Items */}
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <Link
                          href={`/admin/orders/${o.id}`}
                          className="font-mono text-xs sm:text-sm font-bold text-indigo-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1.5"
                        >
                          <span>{o.orderNumber ?? `#${o.id ?? "—"}`}</span>
                          <span className="material-symbols-outlined text-[13px] opacity-0 group-hover:opacity-100 transition-opacity">
                            north_east
                          </span>
                        </Link>
                        <span className="flex items-center gap-1 text-[11px] font-medium text-slate-400 dark:text-zinc-500">
                          <span className="material-symbols-outlined text-[13px]">calendar_today</span>
                          {asOrderDate(o.orderedDate)}
                        </span>
                        {Array.isArray(o.items) && o.items.length > 0 && (
                          <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-slate-500 dark:text-zinc-400">
                            <span className="material-symbols-outlined text-[13px] text-indigo-500 dark:text-cyan-400">
                              shopping_bag
                            </span>
                            <span className="font-semibold text-slate-700 dark:text-zinc-300">
                              {o.items.reduce((s, it) => s + Number(it.quantity ?? 0), 0)} sản phẩm
                            </span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Customer */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500/20 to-cyan-500/20 text-indigo-600 dark:text-cyan-300 font-black text-xs border border-indigo-200/50 dark:border-cyan-500/30">
                          {(o.user?.userName || "U").charAt(0).toUpperCase()}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {o.user?.userName ?? "Khách vãng lai"}
                          </span>
                          {o.user?.id != null && (
                            <span className="font-mono text-[10px] text-slate-400 dark:text-zinc-500">
                              UID #{o.user.id}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center justify-center rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] shadow-xs ${orderStatusTone(o.status)}`}>
                        {viAdminOrderPipelineLabel(o.status)}
                      </span>
                    </td>

                    {/* Payment */}
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
                        isPaid
                          ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30"
                          : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/30"
                      }`}>
                        <span className={`material-symbols-outlined text-[13px] ${isPaid ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
                          {isPaid ? "check_circle" : "schedule"}
                        </span>
                        {isPaid ? "Đã thanh toán" : "Chờ thanh toán"}
                      </span>
                    </td>

                    {/* Total */}
                    <td className="px-6 py-4 text-right">
                      <span className="font-headline text-sm sm:text-base font-black text-slate-900 dark:text-white">
                        {asMoneyVnd(o.total)}
                      </span>
                    </td>

                    {/* Action */}
                    <td className="px-6 py-4 text-center">
                      {o.id != null ? (
                        <Link 
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-100/70 dark:bg-white/[0.04] text-slate-500 dark:text-zinc-400 transition-all hover:scale-110 hover:border-indigo-400/60 hover:bg-indigo-50 dark:hover:bg-cyan-500/20 hover:text-indigo-600 dark:hover:text-cyan-300 shadow-xs" 
                          href={`/admin/orders/${o.id}`}
                          title="Xem chi tiết đơn hàng"
                        >
                          <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                        </Link>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {orders.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-white/5 text-slate-400 dark:text-zinc-500">
              <span className="material-symbols-outlined text-3xl">inbox</span>
            </div>
            <div>
              <h3 className="font-headline text-base font-bold text-slate-900 dark:text-white">Không tìm thấy đơn hàng nào</h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">Thử điều chỉnh lại bộ lọc tiến trình hoặc từ khóa tìm kiếm.</p>
            </div>
          </div>
        )}
      </section>

      {/* ==================== PAGINATION BAR ==================== */}
      <section className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-[#0b0f19]/85 p-4 shadow-xs backdrop-blur-2xl">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-zinc-400 pl-2">
          <span>Trang</span>
          <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-lg bg-indigo-500/10 dark:bg-cyan-400/10 px-2 font-black text-indigo-700 dark:text-cyan-300 border border-indigo-500/20 dark:border-cyan-400/20">
            {result.totalPages === 0 ? 0 : result.page + 1}
          </span>
          <span>/ <strong className="text-slate-900 dark:text-white">{result.totalPages}</strong></span>
          <span className="text-slate-300 dark:text-zinc-700">|</span>
          <span>Tổng cộng <strong>{result.totalItems.toLocaleString("vi-VN")}</strong> đơn hàng</span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            aria-disabled={result.page <= 0}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border px-4 text-xs font-bold transition-all ${
              result.page <= 0
                ? "cursor-not-allowed border-slate-200/50 dark:border-white/5 bg-slate-100/50 dark:bg-white/[0.02] text-slate-400 dark:text-zinc-600 opacity-60"
                : "border-slate-200/90 dark:border-white/10 bg-white/80 dark:bg-white/[0.05] text-slate-700 dark:text-zinc-200 hover:border-indigo-400/60 hover:bg-indigo-50/70 hover:text-indigo-600 dark:hover:border-cyan-400/50 dark:hover:bg-cyan-500/10 dark:hover:text-cyan-300 active:scale-95 shadow-xs"
            }`}
            href={buildHref("/admin/orders", { q, status, paymentStatus, startDate, endDate, page: Math.max(0, result.page - 1), size: result.size })}
          >
            <span className="material-symbols-outlined text-[16px]">chevron_left</span>
            Trang trước
          </Link>

          <Link
            aria-disabled={result.page + 1 >= result.totalPages}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border px-4 text-xs font-bold transition-all ${
              result.page + 1 >= result.totalPages
                ? "cursor-not-allowed border-slate-200/50 dark:border-white/5 bg-slate-100/50 dark:bg-white/[0.02] text-slate-400 dark:text-zinc-600 opacity-60"
                : "border-slate-200/90 dark:border-white/10 bg-white/80 dark:bg-white/[0.05] text-slate-700 dark:text-zinc-200 hover:border-indigo-400/60 hover:bg-indigo-50/70 hover:text-indigo-600 dark:hover:border-cyan-400/50 dark:hover:bg-cyan-500/10 dark:hover:text-cyan-300 active:scale-95 shadow-xs"
            }`}
            href={buildHref("/admin/orders", { q, status, paymentStatus, startDate, endDate, page: result.page + 1, size: result.size })}
          >
            Trang sau
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          </Link>
        </div>
      </section>

    </div>
  );
}
