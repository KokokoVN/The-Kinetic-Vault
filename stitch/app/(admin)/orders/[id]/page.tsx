import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth-server";
import { getAdminOrderById, updateAdminOrderStatus, type AdminOrder } from "@/lib/api";
import { getUserIdFromAccessToken } from "@/lib/auth";
import {
  allowedNextOrderStatuses,
  paymentStatusTone,
  viAdminOrderPipelineLabel,
  viPaymentMethodLabel,
  viPaymentStatusLabel,
} from "@/lib/order-status";
import { KineticSelect } from "@/components/kinetic-select";
import { OrderInvoiceButton } from "@/components/order-invoice-button";
import { parseLabelToTiers } from "@/lib/variant-tier-utils";

export const dynamic = "force-dynamic";

function asMoneyVnd(raw?: number | string | null): string {
  const n = Number(raw ?? 0);
  if (!Number.isFinite(n)) return "—";
  return `${n.toLocaleString("vi-VN")} VND`;
}

function asDateOnlyVi(raw?: string | number[] | null): string {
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

function resolveOrderProductImage(raw?: string | null): string | null {
  const v = String(raw ?? "").trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v) || v.startsWith("data:")) return v;
  const origin = (process.env.API_SERVER_ORIGIN ?? "http://localhost:8900").replace(/\/+$/, "");
  if (v.startsWith("/")) return `${origin}${v}`;
  return `${origin}/api/catalog/admin/products/images/file/${encodeURIComponent(v)}`;
}

// VIP Pro visual stepper steps
const PIPELINE_STEPS = ["CREATED", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

export default async function AdminOrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const sp = (await searchParams) ?? {};
  const errorRaw = Array.isArray(sp.error) ? sp.error[0] : sp.error;
  const error = errorRaw ? decodeURIComponent(String(errorRaw)) : null;
  const session = await getAdminSession();
  const order = await getAdminOrderById(Number(id), { accessToken: session.token });
  
  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-dashed border-rose-300 dark:border-rose-800/60 bg-rose-50/80 dark:bg-rose-950/60 py-20 text-center">
        <span className="material-symbols-outlined text-4xl text-rose-400">error</span>
        <div>
          <h3 className="font-headline text-lg font-bold text-rose-900 dark:text-rose-200">Không tìm thấy đơn hàng</h3>
          <p className="mt-1 text-sm text-rose-700 dark:text-rose-300">Đơn hàng #{id} không tồn tại hoặc bạn không có quyền xem.</p>
        </div>
      </div>
    );
  }

  async function updateStatusAction(formData: FormData) {
    "use server";
    const s = await getAdminSession();
    if (!s.canMutateCatalog) {
      redirect(`/admin/orders/${id}`);
    }
    const userId = getUserIdFromAccessToken(s.token);
    const orderId = Number(String(formData.get("_orderId") ?? 0));
    const status = String(formData.get("status") ?? "").trim();
    const shippingAddress = String(formData.get("shippingAddress") ?? "").trim();
    if (!orderId || !status) {
      redirect(`/admin/orders/${id}`);
    }
    try {
      await updateAdminOrderStatus(
        orderId,
        { status, shippingAddress: shippingAddress || undefined },
        { accessToken: s.token, username: s.username, userId },
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Không thể cập nhật trạng thái. Vui lòng thử lại.";
      redirect(`/admin/orders/${id}?error=${encodeURIComponent(msg)}`);
    }
    revalidatePath(`/admin/orders/${id}`);
    revalidatePath("/admin/orders");
    redirect(`/admin/orders/${id}`);
  }

  const items = Array.isArray(order.items) ? order.items : [];
  const currentStatus = String(order.status ?? "PAYMENT_EXPECTED").trim().toUpperCase();
  const allowed = allowedNextOrderStatuses(currentStatus);
  const isPaid = String(order.paymentStatus).toUpperCase() === "PAID";

  // Calculate current pipeline step index
  let activeStepIndex = PIPELINE_STEPS.indexOf(currentStatus);
  if (activeStepIndex === -1) {
    if (currentStatus === "PACKING" || currentStatus === "READY_TO_SHIP") activeStepIndex = 2; // Treat as processing
    if (currentStatus === "OUT_FOR_DELIVERY") activeStepIndex = 3; // Treat as shipped
    if (currentStatus === "PAYMENT_EXPECTED" || currentStatus === "PAID") activeStepIndex = 1; // Between confirmed and processing
  }

  return (
    <div className="space-y-8 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <nav className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
        <Link href="/admin/orders" className="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400">Đơn hàng</Link>
        <span className="material-symbols-outlined text-[14px]">chevron_right</span>
        <span className="text-indigo-600 dark:text-indigo-400">{order.orderNumber ?? `#${order.id}`}</span>
      </nav>

      {/* FLAGSHIP LUXURY HEADER */}
      <section className="relative overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 p-6 sm:p-10 shadow-sm dark:shadow-2xl backdrop-blur-2xl transition-colors">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-indigo-500/10 dark:bg-indigo-600/20 blur-[100px]" />
          <div className="absolute -right-20 -bottom-20 h-72 w-72 rounded-full bg-violet-500/10 dark:bg-violet-600/20 blur-[100px]" />
        </div>
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/80 dark:bg-indigo-500/10 px-3.5 py-1 text-xs font-black uppercase tracking-[0.18em] text-indigo-700 dark:text-indigo-300 shadow-sm">
              <span className="material-symbols-outlined text-[15px]">receipt_long</span>
              Mã đơn: {order.orderNumber ?? `#${order.id}`}
            </div>
            <h1 className="mt-4 font-headline text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 dark:text-white">
              Chi tiết Đơn hàng
            </h1>
            <p className="mt-2.5 flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
              <span className="material-symbols-outlined text-[18px]">calendar_today</span>
              Ngày đặt: <strong className="text-slate-700 dark:text-slate-300 font-semibold">{asDateOnlyVi(order.createdAt)}</strong>
            </p>
          </div>
          <div className="flex flex-col items-end gap-3 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-zinc-900/70 px-6 py-4 shadow-sm backdrop-blur-md">
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">Tổng giá trị</p>
              <p className="font-headline text-2xl font-black text-slate-900 dark:text-white">{asMoneyVnd(order.total)}</p>
            </div>
            <OrderInvoiceButton orderId={order.id!} />
          </div>
        </div>
      </section>

      {error ? (
        <div className="flex items-center gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-5 py-4 text-rose-700 dark:text-rose-300 shadow-sm backdrop-blur-sm">
          <span className="material-symbols-outlined">error</span>
          <p className="text-sm font-semibold">{error}</p>
        </div>
      ) : null}

      {/* VIP PROGRESS PIPELINE */}
      <section className="relative overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 p-6 sm:p-8 shadow-sm dark:shadow-2xl backdrop-blur-2xl">
        <div className="flex items-center justify-between">
          {PIPELINE_STEPS.map((step, idx) => {
            const isActive = activeStepIndex === idx;
            const isCompleted = activeStepIndex > idx;
            const isPending = activeStepIndex < idx;
            
            return (
              <div key={step} className="relative flex w-full flex-col items-center">
                {/* Connecting Line */}
                {idx !== PIPELINE_STEPS.length - 1 && (
                  <div className={`absolute top-5 left-[50%] h-[2px] w-full ${isCompleted ? 'bg-gradient-to-r from-indigo-500 to-cyan-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]' : 'bg-slate-200 dark:bg-zinc-800'}`} />
                )}
                {/* Node */}
                <div className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all duration-500 ${
                  isCompleted ? 'border-transparent bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-[0_0_15px_rgba(99,102,241,0.4)] scale-110' :
                  isActive ? 'border-cyan-500 bg-white dark:bg-zinc-900 text-cyan-500 shadow-[0_0_20px_rgba(6,182,212,0.4)] scale-125' :
                  'border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-400 dark:text-zinc-500'
                }`}>
                  <span className="material-symbols-outlined text-[18px]">
                    {isCompleted ? 'check' : step === 'CREATED' ? 'inventory_2' : step === 'CONFIRMED' ? 'fact_check' : step === 'PROCESSING' ? 'autorenew' : step === 'SHIPPED' ? 'local_shipping' : 'done_all'}
                  </span>
                </div>
                {/* Label */}
                <span className={`mt-3 text-[10px] font-black uppercase tracking-[0.1em] transition-colors ${isActive ? 'text-cyan-600 dark:text-cyan-400 font-bold' : isCompleted ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-zinc-400'}`}>
                  {viAdminOrderPipelineLabel(step)}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-12">
        <section className="space-y-6 lg:col-span-8">
          {/* INFO GRID */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="group rounded-[1.8rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 p-5 shadow-sm dark:shadow-2xl backdrop-blur-2xl transition-all hover:-translate-y-1 hover:border-indigo-500/40">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                  <span className="material-symbols-outlined">person</span>
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">Khách hàng</p>
                  <p className="font-headline font-bold text-slate-900 dark:text-white">{order.user?.userName ?? "Khách vãng lai"}</p>
                </div>
              </div>
              <p className="mt-4 text-xs font-medium text-slate-500 dark:text-zinc-400">
                ID Khách hàng: <span className="font-mono font-bold text-indigo-600 dark:text-cyan-400">{order.user?.id != null ? `#${order.user.id}` : "—"}</span>
              </p>
            </div>

            <div className="group rounded-[1.8rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 p-5 shadow-sm dark:shadow-2xl backdrop-blur-2xl transition-all hover:-translate-y-1 hover:border-cyan-500/40">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-50 dark:bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20">
                  <span className="material-symbols-outlined">payments</span>
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">Thanh toán</p>
                  <p className="font-headline font-bold text-slate-900 dark:text-white">{viPaymentMethodLabel(order.paymentMethod)}</p>
                </div>
              </div>
              <div className="mt-4">
                <span className={`inline-flex rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] shadow-sm ${paymentStatusTone(order.paymentStatus)}`}>
                  {viPaymentStatusLabel(order.paymentStatus)}
                </span>
              </div>
            </div>

            <div className="group rounded-[1.8rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 p-5 shadow-sm dark:shadow-2xl backdrop-blur-2xl transition-all hover:-translate-y-1 hover:border-sky-500/40">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                  <span className="material-symbols-outlined">calendar_month</span>
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">Ngày đặt hàng</p>
                  <p className="font-headline font-bold text-slate-900 dark:text-white">{asDateOnlyVi(order.orderedDate)}</p>
                </div>
              </div>
            </div>

            <div className="group rounded-[1.8rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 p-5 shadow-sm dark:shadow-2xl backdrop-blur-2xl transition-all hover:-translate-y-1 hover:border-amber-500/40">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                  <span className="material-symbols-outlined">event_available</span>
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">Ngày giao dự kiến</p>
                  <p className="font-headline font-bold text-slate-900 dark:text-white">{asDateOnlyVi(order.estimatedDeliveryDate)}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-[1.8rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 p-6 shadow-sm dark:shadow-2xl backdrop-blur-2xl">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">Địa chỉ Giao Hàng</p>
            <p className="mt-2 text-sm font-semibold leading-relaxed text-slate-900 dark:text-white">{order.shippingAddress?.trim() || "Chưa cập nhật địa chỉ giao hàng."}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-[1.8rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 p-5 shadow-sm dark:shadow-2xl backdrop-blur-2xl flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">Mã Vận Đơn (MVD)</p>
                <p className="mt-2 font-mono text-lg font-black text-indigo-600 dark:text-cyan-400">{order.mvd?.trim() || "—"}</p>
              </div>
              {order.mvd?.trim() && (
                <Link
                  href={`/shipment-tracker?mvd=${encodeURIComponent(order.mvd.trim())}&phone=${encodeURIComponent(order.phoneLast4?.trim() ?? "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 px-3.5 py-2 text-xs font-bold text-cyan-700 dark:text-cyan-300 border border-cyan-200/60 dark:border-cyan-800/40 hover:scale-105 transition-transform shrink-0 shadow-xs"
                >
                  <span>Theo dõi</span>
                  <span className="material-symbols-outlined text-[15px]">open_in_new</span>
                </Link>
              )}
            </div>
            <div className="rounded-[1.8rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 p-5 shadow-sm dark:shadow-2xl backdrop-blur-2xl">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">4 Số Cuối SĐT</p>
              <p className="mt-2 font-mono text-lg font-black text-slate-900 dark:text-white">{order.phoneLast4?.trim() || "—"}</p>
            </div>
          </div>

          {/* HIGH-END RECEIPT TABLE */}
          <div className="overflow-hidden rounded-[2rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 shadow-sm dark:shadow-2xl backdrop-blur-2xl">
            <div className="bg-slate-50/80 dark:bg-zinc-900/60 px-6 py-4 border-b border-slate-200/80 dark:border-white/10">
              <h2 className="font-headline text-sm font-black uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">Danh sách Sản phẩm</h2>
            </div>
            <table className="min-w-full text-left text-sm">
              <thead className="bg-transparent text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                <tr>
                  <th className="px-6 py-4">Sản phẩm</th>
                  <th className="px-6 py-4 text-center">SL</th>
                  <th className="px-6 py-4 text-right">Thành tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {items.map((it, idx) => (
                  <tr key={`${it.id ?? idx}`} className="transition-colors hover:bg-indigo-50/30 dark:hover:bg-indigo-500/10">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-4">
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-100 dark:bg-zinc-800">
                          {(() => {
                            const imgUrl = resolveOrderProductImage(it.productImageSnapshot || it.product?.primaryImageUrl);
                            if (imgUrl) {
                              // eslint-disable-next-line @next/next/no-img-element
                              return <img src={imgUrl} alt="Product" className="h-full w-full object-cover" />;
                            }
                            return (
                              <div className="flex h-full w-full items-center justify-center text-slate-400">
                                <span className="material-symbols-outlined text-xl">inventory_2</span>
                              </div>
                            );
                          })()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-slate-900 dark:text-white truncate">{it.productNameSnapshot || it.product?.productName || "—"}</p>
                          <p className="text-xs text-slate-500 dark:text-zinc-400 font-mono mt-0.5">{it.productSkuSnapshot || it.product?.sku || "—"}</p>
                          {(() => {
                            const tiers = parseLabelToTiers(it.variantLabel);
                            if (tiers.length > 0) {
                              return (
                                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                  {tiers.map((t, idx) => (
                                    <span
                                      key={idx}
                                      className="inline-flex items-center gap-1 rounded bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 text-xs text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/40 font-medium"
                                    >
                                      <span className="text-indigo-500/80">{t.name}:</span>
                                      <span className="font-bold text-indigo-900 dark:text-indigo-200">{t.value}</span>
                                    </span>
                                  ))}
                                </div>
                              );
                            }
                            if (it.variantLabel?.trim()) {
                              return (
                                <p className="mt-2 inline-flex rounded-full bg-gradient-to-r from-indigo-100 to-cyan-100 dark:from-indigo-950/40 dark:to-cyan-950/40 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-indigo-800 dark:text-indigo-300">
                                  {it.variantLabel}
                                </p>
                              );
                            }
                            return null;
                          })()}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-center font-bold text-slate-900 dark:text-white">{Number(it.quantity ?? 0).toLocaleString("vi-VN")}</td>
                    <td className="px-6 py-5 text-right font-headline text-base font-black text-indigo-600 dark:text-cyan-400">{asMoneyVnd(it.subTotal)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50/50 dark:bg-zinc-900/40">
                <tr>
                  <td colSpan={2} className="px-6 py-5 text-right text-xs font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">Tổng Tiền:</td>
                  <td className="px-6 py-5 text-right font-headline text-2xl font-black text-indigo-600 dark:text-cyan-400">{asMoneyVnd(order.total)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* UPDATE FORM */}
        <section className="lg:col-span-4">
          <div className="sticky top-6 rounded-[2rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 p-6 shadow-sm dark:shadow-2xl backdrop-blur-2xl">
            <div className="mb-6 flex items-center gap-3">
              <span className="material-symbols-outlined rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-600 p-2 text-white shadow-md shadow-indigo-600/30">edit_document</span>
              <h2 className="font-headline text-lg font-black text-slate-900 dark:text-white">Cập nhật Đơn hàng</h2>
            </div>
            
            <form action={updateStatusAction} className="space-y-5">
              <input type="hidden" name="_orderId" value={String(order.id ?? "")} />
              
              <div className="space-y-2">
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">
                  Trạng thái đơn hàng
                </label>
                <div className="relative">
                  <KineticSelect
                    name="status"
                    required
                    disabled={!session.canMutateCatalog}
                    value={currentStatus}
                    placeholder="Chọn trạng thái"
                    options={[
                      { value: currentStatus, label: viAdminOrderPipelineLabel(currentStatus), group: "Hiện tại" },
                      ...allowed.map((code) => ({ value: code, label: viAdminOrderPipelineLabel(code), group: "Chuyển sang" })),
                    ]}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">Địa chỉ giao hàng</label>
                <textarea
                  name="shippingAddress"
                  rows={3}
                  defaultValue={order.shippingAddress ?? ""}
                  disabled={!session.canMutateCatalog}
                  placeholder="Nhập địa chỉ giao hàng chi tiết..."
                  className="w-full resize-none rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-zinc-900/60 px-4 py-3 text-sm font-medium text-slate-900 dark:text-white outline-none transition-all focus:border-indigo-500/50 focus:bg-white dark:focus:bg-zinc-900 focus:shadow-[0_0_20px_-5px_rgba(99,102,241,0.2)] disabled:opacity-50"
                />
              </div>

              <button
                type="submit"
                disabled={!session.canMutateCatalog}
                className="group relative flex w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-6 py-3.5 font-bold text-white shadow-lg shadow-indigo-600/30 transition-all hover:scale-[1.02] hover:shadow-indigo-600/50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
              >
                <div className="absolute inset-0 bg-white/20 opacity-0 transition-opacity group-hover:opacity-100"></div>
                <span className="relative z-10 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px]">save</span>
                  Lưu Thay Đổi
                </span>
              </button>
            </form>

            {!session.canMutateCatalog && (
              <p className="mt-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-rose-500">
                <span className="material-symbols-outlined text-[14px]">lock</span>
                Tài khoản chỉ xem
              </p>
            )}

            <div className="mt-6 pt-6 border-t border-slate-200/80 dark:border-white/10">
              <Link href="/admin/orders" className="group flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-zinc-900/60 px-6 py-3.5 text-sm font-bold text-slate-900 dark:text-white transition-all hover:bg-white dark:hover:bg-zinc-800 hover:shadow-md hover:-translate-y-0.5">
                <span className="material-symbols-outlined text-[20px] transition-transform group-hover:-translate-x-1">arrow_back</span>
                Trở về Danh sách
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
