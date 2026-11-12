import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminSession } from "@/lib/auth-server";
import { getAdminVoucher, listAdminVoucherUsages } from "@/lib/sale-api";
import { getAdminOrderById, getAdminUserBrief } from "@/lib/api";

export const dynamic = "force-dynamic";

function moneyVnd(value: number | null | undefined): string {
  const amount = Number(value ?? NaN);
  if (!Number.isFinite(amount)) return "-";
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount);
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
}

function voucherStatus(input: {
  active: boolean;
  startsAt?: string;
  expiresAt?: string;
  usageCount: number;
  maxUsage?: number;
}) {
  const now = new Date();
  const startsAt = input.startsAt ? new Date(input.startsAt) : null;
  const expiresAt = input.expiresAt ? new Date(input.expiresAt) : null;
  const depleted = input.maxUsage != null && input.usageCount >= input.maxUsage;
  if (!input.active)
    return {
      label: "Tạm ngưng",
      className:
        "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300 border border-slate-200 dark:border-white/10",
    };
  if (depleted)
    return {
      label: "Đã hết lượt",
      className:
        "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30",
    };
  if (startsAt && startsAt > now)
    return {
      label: "Sắp áp dụng",
      className:
        "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30",
    };
  if (expiresAt && expiresAt < now)
    return {
      label: "Đã hết hạn",
      className:
        "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300 border border-slate-200 dark:border-white/10",
    };
  return {
    label: "Đang hoạt động",
    className:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30",
  };
}

export default async function AdminVoucherDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const voucherId = Number(id);
  if (!Number.isFinite(voucherId) || voucherId <= 0) notFound();

  const session = await getAdminSession();
  const canWrite = session.canMutateCatalog !== false;
  const voucher = await getAdminVoucher(voucherId, { accessToken: session.token });
  if (!voucher) notFound();

  const usages = await listAdminVoucherUsages(voucherId, { accessToken: session.token });
  const enrichedUsages = await Promise.all(
    usages.map(async (usage) => {
      const [user, order] = await Promise.all([
        getAdminUserBrief(usage.userId, { accessToken: session.token }),
        usage.orderId ? getAdminOrderById(usage.orderId, { accessToken: session.token }) : Promise.resolve(null),
      ]);
      return { ...usage, user, order };
    }),
  );

  const status = voucherStatus(voucher);
  const totalUsers = new Set(enrichedUsages.map((usage) => usage.userId)).size;

  return (
    <div className="space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <section className="relative overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-zinc-950/80 p-8 shadow-sm dark:shadow-2xl backdrop-blur-xl">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-violet-50 dark:bg-violet-500/15 border border-violet-200/60 dark:border-violet-500/30 px-3 py-1 text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
                Voucher #{voucher.id}
              </span>
              <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${status.className}`}>
                {status.label}
              </span>
            </div>
            <h1 className="font-headline text-3xl md:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
              {voucher.code}
            </h1>
            <p className="max-w-3xl text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400">
              {voucher.description || "Chưa có mô tả cho mã giảm giá này."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {canWrite ? (
              <Link
                href={`/admin/sales/vouchers/${voucher.id}/edit`}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-purple-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition-all hover:scale-[1.02]"
              >
                <span className="material-symbols-outlined text-[18px]">edit</span>
                Chỉnh sửa
              </Link>
            ) : null}
            <Link
              href="/admin/sales/vouchers"
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900 px-5 py-3 text-sm font-bold text-slate-700 dark:text-slate-200 shadow-xs transition-colors hover:bg-slate-50 dark:hover:bg-zinc-800"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              Danh sách
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl px-5 py-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">Trạng thái</p>
          <span className={`mt-2.5 inline-flex rounded-full px-3 py-1 text-xs font-bold ${status.className}`}>
            {status.label}
          </span>
        </div>
        <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl px-5 py-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">Khuyến mãi</p>
          <p className="mt-2 font-headline text-2xl font-black text-indigo-600 dark:text-indigo-400">
            {voucher.discountType === "PERCENT" ? `${voucher.discountValue}%` : moneyVnd(voucher.discountValue)}
          </p>
        </div>
        <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl px-5 py-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">Đã dùng</p>
          <p className="mt-2 font-headline text-2xl font-black text-slate-900 dark:text-white">
            {voucher.usageCount.toLocaleString("vi-VN")}
          </p>
        </div>
        <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl px-5 py-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">Số user đã dùng</p>
          <p className="mt-2 font-headline text-2xl font-black text-slate-900 dark:text-white">
            {totalUsers.toLocaleString("vi-VN")}
          </p>
        </div>
        <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl px-5 py-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">Còn lại</p>
          <p className="mt-2 font-headline text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {voucher.maxUsage != null ? Math.max(0, voucher.maxUsage - voucher.usageCount).toLocaleString("vi-VN") : "∞"}
          </p>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl p-6 md:p-8 shadow-sm">
        <h2 className="mb-5 font-headline text-lg font-black text-slate-900 dark:text-white">Chi tiết điều kiện áp dụng</h2>
        <div className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-100 dark:border-white/5 bg-slate-50/70 dark:bg-white/5 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Kiểu giảm</p>
            <p className="mt-1 font-bold text-slate-900 dark:text-white">{voucher.discountType === "PERCENT" ? "Theo phần trăm" : "Theo số tiền"}</p>
          </div>
          <div className="rounded-2xl border border-slate-100 dark:border-white/5 bg-slate-50/70 dark:bg-white/5 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Đơn tối thiểu</p>
            <p className="mt-1 font-bold text-slate-900 dark:text-white">{moneyVnd(voucher.minOrderAmount)}</p>
          </div>
          <div className="rounded-2xl border border-slate-100 dark:border-white/5 bg-slate-50/70 dark:bg-white/5 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Tối đa / user</p>
            <p className="mt-1 font-bold text-slate-900 dark:text-white">{voucher.maxUsagePerUser ?? 1}</p>
          </div>
          <div className="rounded-2xl border border-slate-100 dark:border-white/5 bg-slate-50/70 dark:bg-white/5 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Giảm tối đa</p>
            <p className="mt-1 font-bold text-slate-900 dark:text-white">{moneyVnd(voucher.maxDiscountAmount)}</p>
          </div>
          <div className="rounded-2xl border border-slate-100 dark:border-white/5 bg-slate-50/70 dark:bg-white/5 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Bắt đầu</p>
            <p className="mt-1 font-bold text-slate-900 dark:text-white">{formatDateTime(voucher.startsAt)}</p>
          </div>
          <div className="rounded-2xl border border-slate-100 dark:border-white/5 bg-slate-50/70 dark:bg-white/5 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Hết hạn</p>
            <p className="mt-1 font-bold text-slate-900 dark:text-white">{formatDateTime(voucher.expiresAt)}</p>
          </div>
          <div className="rounded-2xl border border-slate-100 dark:border-white/5 bg-slate-50/70 dark:bg-white/5 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Tổng lượt tối đa</p>
            <p className="mt-1 font-bold text-slate-900 dark:text-white">{voucher.maxUsage != null ? voucher.maxUsage.toLocaleString("vi-VN") : "∞"}</p>
          </div>
          <div className="rounded-2xl border border-slate-100 dark:border-white/5 bg-slate-50/70 dark:bg-white/5 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Lịch sử dùng</p>
            <p className="mt-1 font-bold text-slate-900 dark:text-white">{enrichedUsages.length.toLocaleString("vi-VN")} bản ghi</p>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-zinc-950/80 backdrop-blur-xl shadow-sm dark:shadow-2xl">
        <div className="border-b border-slate-200/80 dark:border-white/10 px-6 py-5">
          <h2 className="font-headline text-xl font-black text-slate-900 dark:text-white">User đã sử dụng voucher</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Hiển thị user, đơn hàng và thời điểm đã dùng mã voucher này.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-left">
            <thead className="border-b border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-zinc-900/50">
              <tr>
                <th className="px-6 py-4 text-xs font-black uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">User</th>
                <th className="px-6 py-4 text-xs font-black uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">Tài khoản</th>
                <th className="px-6 py-4 text-xs font-black uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">Đơn hàng</th>
                <th className="px-6 py-4 text-right text-xs font-black uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">Giá trị đơn</th>
                <th className="px-6 py-4 text-xs font-black uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">Thời điểm dùng</th>
                <th className="px-6 py-4 text-right text-xs font-black uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {enrichedUsages.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-sm font-medium text-slate-400">
                    Chưa có user nào sử dụng voucher này.
                  </td>
                </tr>
              ) : (
                enrichedUsages.map((usage) => (
                  <tr key={usage.id} className="transition-colors hover:bg-slate-50/80 dark:hover:bg-white/5">
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-900 dark:text-white">User #{usage.userId}</p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{usage.user?.role?.roleName ?? "Khách hàng"}</p>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-700 dark:text-slate-300">
                      <p className="font-semibold text-slate-900 dark:text-white">{usage.user?.userName ?? "-"}</p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{usage.user?.email ?? "-"}</p>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-700 dark:text-slate-300">
                      {usage.orderId ? (
                        <>
                          <p className="font-semibold text-slate-900 dark:text-white">#{usage.orderId}</p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{usage.order?.orderNumber ?? usage.order?.mvd ?? "-"}</p>
                        </>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="px-6 py-4 text-right text-sm font-bold text-slate-900 dark:text-white">{moneyVnd(Number(usage.order?.total ?? NaN))}</td>
                    <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">{formatDateTime(usage.usedAt)}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/admin/customers/${usage.userId}`}
                          title="Xem user"
                          className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition hover:bg-blue-50 dark:hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-blue-400"
                        >
                          <span className="material-symbols-outlined text-[20px]">person</span>
                        </Link>
                        {usage.orderId ? (
                          <Link
                            href={`/admin/orders/${usage.orderId}`}
                            title="Xem đơn hàng"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition hover:bg-emerald-50 dark:hover:bg-emerald-500/10 hover:text-emerald-600 dark:hover:text-emerald-400"
                          >
                            <span className="material-symbols-outlined text-[20px]">receipt_long</span>
                          </Link>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
