import Link from "next/link";
import { cookies } from "next/headers";
import {
  getUsernameFromAccessToken,
  isAccessTokenExpired,
  getUserIdFromAccessToken,
} from "@/lib/auth";
import { StorefrontLayout } from "@/components/storefront-layout";
import { getResolvedApiRoot } from "@/app/api/cart/_shared";
import { syncOrderPaidFromPaymentRecords } from "@/lib/order-payment-sync";
import { PostSuccessRefresh } from "./post-success-refresh";
import { getMyOrderById } from "@/lib/api";

export const dynamic = "force-dynamic";

function asMoneyVnd(raw?: number | string | null): string {
  const n = Number(raw ?? 0);
  if (!Number.isFinite(n)) return "—";
  return `${n.toLocaleString("vi-VN")} đ`;
}

function statusColor(status?: string | null) {
  switch (status) {
    case "PENDING":
    case "CONFIRMED":
    case "PROCESSING":
      return "text-indigo-700 dark:text-cyan-300 bg-indigo-50 dark:bg-cyan-950/60 border-indigo-200 dark:border-cyan-800/60";
    case "SHIPPED":
      return "text-cyan-700 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/60 border-cyan-200 dark:border-cyan-800/60";
    case "DELIVERED":
      return "text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/60";
    case "CANCELLED":
      return "text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800/60";
    default:
      return "text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-zinc-900 border-slate-200 dark:border-white/10";
  }
}

function statusLabel(status?: string | null) {
  switch (status) {
    case "PENDING":
      return "Chờ xác nhận";
    case "CONFIRMED":
      return "Đã xác nhận";
    case "PROCESSING":
      return "Đang đóng gói";
    case "SHIPPED":
      return "Đang vận chuyển";
    case "DELIVERED":
      return "Giao thành công";
    case "CANCELLED":
      return "Đã hủy";
    default:
      return status || "Đang xử lý";
  }
}

function paymentMethodLabel(method?: string | null) {
  switch (method?.toUpperCase()) {
    case "COD":
      return "Thanh toán khi nhận hàng (COD)";
    case "BANK_TRANSFER":
    case "SEPAY":
      return "Chuyển khoản SePay QR";
    case "VNPAY":
      return "Cổng thanh toán VNPAY";
    case "PAYOS":
      return "Cổng thanh toán PayOS";
    default:
      return method || "Thanh toán khi nhận hàng";
  }
}

async function reconcileOrderPaidFromPayments(
  orderId: number,
  accessToken?: string | null,
): Promise<void> {
  const paymentBase = (
    process.env.PAYMENT_SERVICE_URL ?? "http://localhost:8814"
  )
    .trim()
    .replace(/\/+$/, "");
  const apiRoot = getResolvedApiRoot();
  const urlDirect = `${paymentBase}/order/${orderId}/reconcile-paid`;
  const urlGw = `${apiRoot}/payments/order/${orderId}/reconcile-paid`;
  const token = String(accessToken ?? "").trim();
  const gwHeaders: Record<string, string> = {};
  if (token) gwHeaders.Authorization = `Bearer ${token}`;
  try {
    const direct = await fetch(urlDirect, {
      method: "POST",
      cache: "no-store",
    });
    if (direct.ok) return;
    await fetch(urlGw, {
      method: "POST",
      cache: "no-store",
      headers: gwHeaders,
    });
  } catch {
    try {
      await fetch(urlGw, {
        method: "POST",
        cache: "no-store",
        headers: gwHeaders,
      });
    } catch {
      /* ignore */
    }
  }
}

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams?: Promise<{ orderId?: string; orderNumber?: string }>;
}) {
  const jar = await cookies();
  const accessToken = jar.get("accessToken")?.value;
  const isLoggedIn = Boolean(accessToken) && !isAccessTokenExpired(accessToken);
  const username = isLoggedIn ? getUsernameFromAccessToken(accessToken) : null;
  const userId = isLoggedIn ? getUserIdFromAccessToken(accessToken) : null;
  const sp = (await searchParams) ?? {};
  const orderId = Number(sp.orderId ?? 0);
  const detailHref =
    Number.isFinite(orderId) && orderId > 0
      ? `/my-orders/${orderId}`
      : "/my-orders";

  let orderDetail = null;
  if (orderId > 0 && userId) {
    await reconcileOrderPaidFromPayments(orderId, accessToken);
    await syncOrderPaidFromPaymentRecords(orderId, accessToken);
    orderDetail = await getMyOrderById(orderId, { accessToken, userId });
  }

  const orderNumber =
    orderDetail?.orderNumber || (orderId > 0 ? `#${orderId}` : "—");

  return (
    <StorefrontLayout
      isLoggedIn={isLoggedIn}
      username={username}
      activeMenu="orders"
    >
      {orderId > 0 ? <PostSuccessRefresh orderId={orderId} /> : null}

      <div className="relative min-h-[calc(100vh-80px)] overflow-hidden py-12 md:py-20">
        {/* Ambient VIP Cyber Lighting */}
        <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[600px] w-[1000px] rounded-full bg-gradient-to-b from-emerald-500/15 via-indigo-600/10 to-transparent blur-[140px]" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-[450px] w-[450px] rounded-full bg-cyan-500/10 blur-[120px]" />

        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {/* Main Success Container */}
          <div className="relative overflow-hidden rounded-[2.5rem] sm:rounded-[3rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/85 p-6 sm:p-12 shadow-2xl backdrop-blur-2xl transition-all">
            {/* Header Success Section */}
            <div className="relative flex flex-col items-center text-center">
              {/* VIP Flagship Badge */}
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-50/80 dark:bg-emerald-500/10 px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.25em] text-emerald-700 dark:text-emerald-300 shadow-sm backdrop-blur-md mb-6 animate-pulse">
                <span className="material-symbols-outlined text-[15px]">
                  verified
                </span>
                VIP Order Confirmed · Hỏa Tốc 2H
              </div>

              {/* Glowing 3D Checkmark Emblem */}
              <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-white shadow-[0_0_50px_rgba(16,185,129,0.35)] ring-8 ring-emerald-500/15 dark:ring-emerald-500/20">
                <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-t-3xl bg-gradient-to-b from-white/35 to-transparent" />
                <span className="material-symbols-outlined text-[52px] drop-shadow-md">
                  check
                </span>
              </div>

              <h1 className="mt-6 font-headline text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white drop-shadow-xs">
                Đặt Hàng Thành Công!
              </h1>
              <p className="mt-3 max-w-xl text-sm sm:text-base font-medium text-slate-600 dark:text-zinc-400 leading-relaxed">
                Hệ thống The Kinetic Vault đã tiếp nhận đơn hàng. Đơn hàng của
                bạn đã được đưa vào hàng đợi xử lý ưu tiên.
              </p>

              {/* VIP 4-Step Order Progress Stepper */}
              <div className="mt-10 w-full max-w-2xl">
                <div className="grid grid-cols-4 gap-2 sm:gap-4 text-center">
                  {/* Step 1: Placed */}
                  <div className="flex flex-col items-center gap-2">
                    <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-lg shadow-emerald-500/25">
                      <span className="material-symbols-outlined text-[20px] sm:text-[24px]">
                        task_alt
                      </span>
                    </div>
                    <div>
                      <p className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        Tiếp nhận
                      </p>
                      <p className="hidden sm:block text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                        Đã xác nhận
                      </p>
                    </div>
                  </div>

                  {/* Step 2: Processing */}
                  <div className="flex flex-col items-center gap-2">
                    <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-cyan-400 border border-indigo-200 dark:border-indigo-500/30">
                      <span className="material-symbols-outlined text-[20px] sm:text-[24px] animate-spin">
                        sync
                      </span>
                    </div>
                    <div>
                      <p className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-indigo-600 dark:text-cyan-400">
                        Đóng gói
                      </p>
                      <p className="hidden sm:block text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                        Kiểm định VIP
                      </p>
                    </div>
                  </div>

                  {/* Step 3: Shipping */}
                  <div className="flex flex-col items-center gap-2 opacity-60">
                    <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-2xl bg-slate-100 dark:bg-zinc-800 text-slate-400">
                      <span className="material-symbols-outlined text-[20px] sm:text-[24px]">
                        rocket_launch
                      </span>
                    </div>
                    <div>
                      <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-500">
                        Vận chuyển
                      </p>
                      <p className="hidden sm:block text-[11px] font-medium text-slate-400">
                        Hỏa tốc 2H
                      </p>
                    </div>
                  </div>

                  {/* Step 4: Complete */}
                  <div className="flex flex-col items-center gap-2 opacity-60">
                    <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-2xl bg-slate-100 dark:bg-zinc-800 text-slate-400">
                      <span className="material-symbols-outlined text-[20px] sm:text-[24px]">
                        military_tech
                      </span>
                    </div>
                    <div>
                      <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-500">
                        Hoàn tất
                      </p>
                      <p className="hidden sm:block text-[11px] font-medium text-slate-400">
                        +5% điểm VIP
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Electronic VIP Ticket / Order Summary */}
            <div className="mt-12 overflow-hidden rounded-[2rem] border border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-zinc-900/60 p-6 sm:p-8 backdrop-blur-xl">
              {/* Ticket Top bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/60 dark:border-white/10 pb-6">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                    Mã đơn hàng điện tử
                  </p>
                  <p className="mt-1 font-mono text-xl sm:text-2xl font-black text-indigo-600 dark:text-cyan-400 tracking-tight">
                    {orderNumber}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold ${statusColor(orderDetail?.status ?? "CONFIRMED")}`}
                  >
                    <span className="material-symbols-outlined text-[14px]">
                      check_circle
                    </span>
                    {statusLabel(orderDetail?.status ?? "CONFIRMED")}
                  </span>
                </div>
              </div>

              {/* Details Grid */}
              <div className="grid gap-6 py-6 sm:grid-cols-2 text-sm">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Thời gian tạo đơn
                  </p>
                  <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                    {orderDetail?.createdAt
                      ? new Date(
                          orderDetail.createdAt as string | number,
                        ).toLocaleDateString("vi-VN", {
                          hour: "2-digit",
                          minute: "2-digit",
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })
                      : new Date().toLocaleDateString("vi-VN")}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Phương thức thanh toán
                  </p>
                  <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                    {paymentMethodLabel(orderDetail?.paymentMethod)}
                  </p>
                </div>

                {orderDetail?.shippingAddress && (
                  <div className="sm:col-span-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Địa chỉ giao hàng
                    </p>
                    <p className="mt-1 font-semibold text-slate-900 dark:text-white break-words">
                      {typeof orderDetail.shippingAddress === "object"
                        ? JSON.stringify(orderDetail.shippingAddress)
                        : String(orderDetail.shippingAddress)}
                    </p>
                  </div>
                )}
              </div>

              {/* Perforated Divider Line */}
              <div className="relative -mx-6 sm:-mx-8 my-2 border-t-2 border-dashed border-slate-200 dark:border-white/10" />

              {/* Total & VIP Free Shipping */}
              <div className="pt-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Phí giao hàng &amp; Ưu đãi
                  </p>
                  <p className="mt-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">
                      local_shipping
                    </span>
                    Freeship toàn quốc (Đặc quyền VIP)
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Tổng thanh toán
                  </p>
                  <p className="mt-1 font-headline text-2xl sm:text-3xl font-black bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 dark:from-indigo-400 dark:via-cyan-300 dark:to-cyan-400 bg-clip-text text-transparent">
                    {orderDetail?.total != null
                      ? asMoneyVnd(orderDetail.total)
                      : "—"}
                  </p>
                </div>
              </div>
            </div>

            {/* 3 VIP Guarantees */}
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-zinc-900/40 p-4">
                <span className="material-symbols-outlined text-2xl text-cyan-500">
                  rocket_launch
                </span>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Giao Hỏa Tốc
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Chỉ từ 2h trong nội thành
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-zinc-900/40 p-4">
                <span className="material-symbols-outlined text-2xl text-emerald-500">
                  verified
                </span>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    1 Đổi 1 Trong 30 Ngày
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Bảo hành chính hãng 100%
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-zinc-900/40 p-4">
                <span className="material-symbols-outlined text-2xl text-indigo-500">
                  military_tech
                </span>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Tích Điểm VIP
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Hoàn xu cho lần mua sau
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link
                href={detailHref}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 px-8 py-4 text-xs sm:text-sm font-black uppercase tracking-wider text-white shadow-xl shadow-indigo-500/25 transition-all duration-300 hover:scale-[1.02] hover:shadow-indigo-500/40 active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-[18px]">
                  receipt_long
                </span>
                Xem chi tiết &amp; Tracking
              </Link>
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-zinc-900/80 px-8 py-4 text-xs sm:text-sm font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 shadow-sm transition-all duration-300 hover:bg-slate-100 dark:hover:bg-zinc-800 hover:border-indigo-400 active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-[18px]">
                  shopping_bag
                </span>
                Tiếp tục mua sắm
              </Link>
            </div>
          </div>
        </div>
      </div>
    </StorefrontLayout>
  );
}
