import Link from "next/link";
import { getAdminSession } from "@/lib/auth-server";
import { getAdminUserBrief, listAdminCarts, type AdminCart, type AdminUserBrief } from "@/lib/api";
import { CartListAutoFilterForm } from "@/components/cart-list-auto-filter-form";
import { ClearAllCartsButton } from "@/components/clear-all-carts-button";
import { parseLabelToTiers } from "@/lib/variant-tier-utils";

export const dynamic = "force-dynamic";

type PageSearchParams = {
  q?: string;
  page?: string;
  pageSize?: string;
};

function normalizePageSize(raw?: string): number {
  const n = Number(raw ?? 10);
  if ([10, 20, 50].includes(n)) {
    return n;
  }
  return 10;
}

function queryString(base: { q: string; pageSize: number; page: number }): string {
  const p = new URLSearchParams();
  if (base.q.trim()) {
    p.set("q", base.q.trim());
  }
  p.set("pageSize", String(base.pageSize));
  p.set("page", String(base.page));
  return p.toString();
}

function parseUserIdFromCartId(cartId?: string | null): number | null {
  const raw = String(cartId ?? "").trim();
  const m = raw.match(/^cart:user:(\d+)$/i);
  if (!m) return null;
  const id = Number(m[1]);
  return Number.isFinite(id) && id > 0 ? id : null;
}

function asMoneyVnd(raw?: number | string | null): string {
  const n = Number(raw ?? 0);
  if (!Number.isFinite(n)) return "0 ₫";
  return `${n.toLocaleString("vi-VN")} ₫`;
}

function resolveImageUrl(raw: string): string {
  const v = raw.trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v) || v.startsWith("data:")) return v;
  const origin = (process.env.API_SERVER_ORIGIN ?? "http://localhost:8900").replace(/\/+$/, "");
  if (v.startsWith("/")) return `${origin}${v}`;
  return `${origin}/api/catalog/admin/products/images/file/${v}`;
}

function resolveCartItemImage(item: unknown): string | null {
  if (!item || typeof item !== "object") return null;
  const root = item as Record<string, unknown>;
  const variantImg = root.variantImageUrl ?? root.variant_image_url;
  if (typeof variantImg === "string" && variantImg.trim()) return resolveImageUrl(variantImg);
  const direct = root.productImageSnapshot;
  if (typeof direct === "string" && direct.trim()) return resolveImageUrl(direct);
  const product = root.product;
  if (!product || typeof product !== "object") return null;
  const p = product as Record<string, unknown>;
  const primary = p.primaryImageUrl;
  if (typeof primary === "string" && primary.trim()) return resolveImageUrl(primary);
  return null;
}

function cartMatchesQuery(cart: AdminCart, uid: number | null, user: AdminUserBrief | null | undefined, qLower: string): boolean {
  if (!qLower) return true;
  const parts: string[] = [String(cart.cartId ?? "")];
  if (uid != null) {
    parts.push(String(uid), `user #${uid}`);
  }
  if (user) {
    parts.push(String(user.userName ?? ""), String(user.email ?? ""), String(user.phoneNumber ?? ""));
  }
  const items = Array.isArray(cart.items) ? cart.items : [];
  for (const it of items) {
    parts.push(
      String(it.productNameSnapshot ?? ""),
      String(it.product?.productName ?? ""),
      String(it.productSkuSnapshot ?? ""),
      String(it.variantLabel ?? ""),
    );
  }
  return parts.some((s) => s.toLowerCase().includes(qLower));
}

export default async function AdminCartsPage({ searchParams }: { searchParams?: Promise<PageSearchParams> }) {
  const sp = searchParams ? await searchParams : undefined;
  const q = String(sp?.q ?? "").trim();
  const qLower = q.toLowerCase();
  const pageSize = normalizePageSize(sp?.pageSize);
  const pageRaw = Number(sp?.page ?? 1);
  const requestedPage = Number.isFinite(pageRaw) && pageRaw > 0 ? Math.floor(pageRaw) : 1;

  const session = await getAdminSession();
  const carts = await listAdminCarts({ accessToken: session.token });

  const userIds = Array.from(new Set(carts.map((c) => parseUserIdFromCartId(c.cartId)).filter((id): id is number => id != null)));
  const userLookup = new Map<number, Awaited<ReturnType<typeof getAdminUserBrief>>>();
  await Promise.all(
    userIds.map(async (id) => {
      const profile = await getAdminUserBrief(id, { accessToken: session.token });
      userLookup.set(id, profile);
    }),
  );

  const totalCarts = carts.length;
  const totalItems = carts.reduce((sum, c) => sum + Number(c.itemCount ?? 0), 0);
  const totalValue = carts.reduce((sum, c) => sum + Number(c.total ?? 0), 0);

  const filtered = carts.filter((c) => {
    const uid = parseUserIdFromCartId(c.cartId);
    const user = uid != null ? userLookup.get(uid) : null;
    return cartMatchesQuery(c, uid, user, qLower);
  });

  const totalFiltered = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const page = Math.min(requestedPage, totalPages);
  const start = (page - 1) * pageSize;
  const paged = filtered.slice(start, start + pageSize);

  const prevHref = `/admin/carts?${queryString({ q, pageSize, page: Math.max(1, page - 1) })}`;
  const nextHref = `/admin/carts?${queryString({ q, pageSize, page: Math.min(totalPages, page + 1) })}`;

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
                Realtime Redis Vault
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/80 dark:bg-emerald-950/40 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                </span>
                Đồng bộ tự động
              </span>
            </div>

            <h1 className="mt-3.5 font-headline text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white drop-shadow-xs">
              Giỏ Hàng Người Dùng
            </h1>
            <p className="mt-2 max-w-2xl text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium leading-relaxed">
              Theo dõi trực tiếp giỏ hàng đang lưu trữ trong Redis Cluster, phân tích các sản phẩm có tỷ lệ chọn mua cao và giá trị giỏ hàng ước tính.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-4 py-3 shadow-xs backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 shadow-xs">
                <span className="material-symbols-outlined text-[22px]">category</span>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">Tổng sản phẩm</p>
                <p className="font-headline text-2xl font-black text-slate-900 dark:text-white">{totalItems.toLocaleString("vi-VN")}</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-4 py-3 shadow-xs backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shadow-xs">
                <span className="material-symbols-outlined text-[22px]">payments</span>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">Giá trị ước tính</p>
                <p className="font-headline text-2xl font-black text-emerald-600 dark:text-emerald-400">{asMoneyVnd(totalValue)}</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-4 py-3 shadow-xs backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-cyan-400 shadow-xs">
                <span className="material-symbols-outlined text-[22px]">shopping_cart</span>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">Giỏ hoạt động</p>
                <p className="font-headline text-2xl font-black text-slate-900 dark:text-white">{totalCarts}</p>
              </div>
            </div>

            {totalCarts > 0 && (
              <div className="flex items-center">
                <ClearAllCartsButton />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ==================== FILTER COMMAND CENTER ==================== */}
      <section className="relative overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-[#0b0f19]/85 p-6 shadow-sm dark:shadow-2xl backdrop-blur-2xl">
        <CartListAutoFilterForm q={q} pageSize={pageSize} />
        <p className="mt-3 text-xs text-slate-500 dark:text-zinc-400 font-medium">
          {q ? (
            <>
              Kết quả lọc: <strong className="font-black text-indigo-600 dark:text-cyan-400">{totalFiltered}</strong> / {totalCarts} giỏ phù hợp từ khóa &ldquo;{q}&rdquo;.
              {totalPages > 1 ? (
                <>
                  {" "}
                  · Trang <strong className="font-black text-indigo-600 dark:text-cyan-400">{page}</strong>/{totalPages}
                </>
              ) : null}
            </>
          ) : (
            <>
              Đang hiển thị <strong className="font-black text-indigo-600 dark:text-cyan-400">{paged.length}</strong> giỏ trên trang {page}/{totalPages} (tổng {totalFiltered} giỏ hàng).
            </>
          )}
        </p>
      </section>

      {/* ==================== CARTS EXPANDABLE LIST ==================== */}
      <section className="flex flex-col gap-3.5">
        {paged.map((cart: AdminCart, idx) => {
          const items = Array.isArray(cart.items) ? cart.items : [];
          const uid = parseUserIdFromCartId(cart.cartId);
          const user = uid != null ? userLookup.get(uid) : null;
          const displayName = uid != null ? user?.userName?.trim() || `User #${uid}` : "Khách vãng lai";
          
          return (
            <details
              key={`${cart.cartId ?? "cart"}-${start + idx}`}
              className="group overflow-hidden rounded-[2rem] border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#0b0f19]/90 backdrop-blur-2xl shadow-xs open:ring-1 open:ring-indigo-500/40 transition-all duration-300"
            >
              <summary className="flex cursor-pointer list-none items-center gap-3 bg-slate-50/50 dark:bg-white/[0.02] hover:bg-slate-100/60 dark:hover:bg-white/[0.05] transition-colors px-6 py-4 marker:hidden sm:gap-6 [&::-webkit-details-marker]:hidden">
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500/20 to-cyan-500/20 text-indigo-700 dark:text-cyan-300 font-headline font-black text-xs border border-indigo-200/50 dark:border-cyan-500/30 shadow-xs">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      {displayName}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-slate-400 dark:text-zinc-500 font-mono">
                      {cart.cartId ?? "—"}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-5 sm:gap-8 text-right">
                  <div>
                    <p className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">Sản phẩm</p>
                    <p className="font-headline text-sm sm:text-base font-black text-slate-900 dark:text-white">
                      {Number(cart.itemCount ?? 0).toLocaleString("vi-VN")}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">Tổng tiền</p>
                    <p className="font-headline text-sm sm:text-base font-black text-indigo-600 dark:text-cyan-400">
                      {asMoneyVnd(cart.total)}
                    </p>
                  </div>

                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] text-slate-500 dark:text-zinc-400 transition-transform duration-300 group-open:-rotate-180 group-open:text-indigo-600 dark:group-open:text-cyan-400 shadow-xs"
                    aria-hidden
                  >
                    <span className="material-symbols-outlined text-[18px]">keyboard_arrow_down</span>
                  </span>
                </div>
              </summary>

              <div className="border-t border-slate-100 dark:border-white/[0.06] bg-slate-50/30 dark:bg-black/20 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-white/[0.06] pb-4">
                  <div className="text-xs">
                    <span className="text-slate-400 dark:text-zinc-500">Email: </span>
                    <strong className="text-slate-800 dark:text-zinc-200">
                      {uid != null ? user?.email?.trim() || "Chưa có email" : "Không có tài khoản liên kết"}
                    </strong>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-slate-100 dark:bg-white/[0.05] px-3 py-1 text-[11px] font-mono text-slate-600 dark:text-zinc-300 border border-slate-200/60 dark:border-white/10">
                      {cart.cartId ?? "—"}
                    </span>
                    {uid != null && (
                      <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30 px-3 py-1 text-[11px] font-black">
                        UID #{uid}
                      </span>
                    )}
                  </div>
                </div>

                <p className="mt-4 text-[10px] font-black uppercase tracking-[0.2em] text-indigo-600 dark:text-cyan-400">
                  Chi tiết hàng hóa trong giỏ
                </p>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {items.length > 0 ? (
                    items.map((it, itemIdx) => {
                      const variantLabel = String(it.variantLabel ?? "").trim();
                      const imageUrl = resolveCartItemImage(it);
                      return (
                        <div
                          key={`${it.id ?? "i"}-${itemIdx}`}
                          className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-white/[0.03] p-3 shadow-xs"
                        >
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/50 dark:border-white/5">
                            {imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={imageUrl} alt={it.productNameSnapshot || it.product?.productName || "Sản phẩm"} className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[10px] text-slate-400">No img</div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                              {it.productNameSnapshot || it.product?.productName || "—"}
                            </p>
                            {(() => {
                              const tiers = parseLabelToTiers(variantLabel);
                              if (tiers.length > 0) {
                                return (
                                  <div className="mt-1 flex flex-wrap items-center gap-1">
                                    {tiers.map((t, tidx) => (
                                      <span
                                        key={tidx}
                                        className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-700 dark:text-zinc-300"
                                      >
                                        <span className="text-slate-400">{t.name}:</span>
                                        <span className="font-bold text-slate-900 dark:text-white">{t.value}</span>
                                      </span>
                                    ))}
                                  </div>
                                );
                              }
                              return (
                                <p className="mt-0.5 text-[10.5px] text-slate-400 dark:text-zinc-500">
                                  Biến thể: <span className="font-semibold text-slate-700 dark:text-zinc-300">{variantLabel || "Tiêu chuẩn"}</span>
                                </p>
                              );
                            })()}
                            <p className="mt-1 text-[11px] font-black text-indigo-600 dark:text-cyan-400">
                              x{Number(it.quantity ?? 0).toLocaleString("vi-VN")} · {asMoneyVnd(it.subTotal)}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <span className="text-xs text-slate-400">Không có dữ liệu mặt hàng trong giỏ này</span>
                  )}
                </div>
              </div>
            </details>
          );
        })}
      </section>

      {totalCarts === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-slate-200 dark:border-white/10 bg-white/50 dark:bg-[#0b0f19]/50 py-16 text-center backdrop-blur-md">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-white/5 text-slate-400 dark:text-zinc-500">
            <span className="material-symbols-outlined text-3xl">shopping_cart</span>
          </div>
          <p className="font-headline text-base font-bold text-slate-900 dark:text-white">Chưa có giỏ hàng nào đang lưu trữ</p>
          <p className="text-xs text-slate-400 dark:text-zinc-500">Khi khách hàng thêm sản phẩm vào giỏ, dữ liệu sẽ hiển thị thời gian thực tại đây.</p>
        </div>
      ) : null}

      {/* ==================== PAGINATION BAR ==================== */}
      {totalFiltered > 0 ? (
        <section className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-[#0b0f19]/85 p-4 shadow-xs backdrop-blur-2xl">
          <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 pl-2">
            Trang <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-lg bg-indigo-500/10 dark:bg-cyan-400/10 px-2 font-black text-indigo-700 dark:text-cyan-300 border border-indigo-500/20 dark:border-cyan-400/20">{page}</span> / <strong className="text-slate-900 dark:text-white">{totalPages}</strong> · Tổng cộng <strong className="text-indigo-600 dark:text-cyan-400">{totalFiltered.toLocaleString("vi-VN")}</strong> giỏ hàng
          </p>
          <div className="flex items-center gap-2">
            <Link
              prefetch
              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border px-4 text-xs font-bold transition-all ${
                page <= 1
                  ? "pointer-events-none border-slate-200/50 dark:border-white/5 bg-slate-100/50 dark:bg-white/[0.02] text-slate-400 dark:text-zinc-600 opacity-60"
                  : "border-slate-200/90 dark:border-white/10 bg-white/80 dark:bg-white/[0.05] text-slate-700 dark:text-zinc-200 hover:border-indigo-400/60 hover:bg-indigo-50/70 hover:text-indigo-600 dark:hover:border-cyan-400/50 dark:hover:bg-cyan-500/10 dark:hover:text-cyan-300 active:scale-95 shadow-xs"
              }`}
              href={prevHref}
              aria-disabled={page <= 1}
            >
              <span className="material-symbols-outlined text-[16px]">chevron_left</span>
              Trang trước
            </Link>
            <Link
              prefetch
              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border px-4 text-xs font-bold transition-all ${
                page >= totalPages
                  ? "pointer-events-none border-slate-200/50 dark:border-white/5 bg-slate-100/50 dark:bg-white/[0.02] text-slate-400 dark:text-zinc-600 opacity-60"
                  : "border-slate-200/90 dark:border-white/10 bg-white/80 dark:bg-white/[0.05] text-slate-700 dark:text-zinc-200 hover:border-indigo-400/60 hover:bg-indigo-50/70 hover:text-indigo-600 dark:hover:border-cyan-400/50 dark:hover:bg-cyan-500/10 dark:hover:text-cyan-300 active:scale-95 shadow-xs"
              }`}
              href={nextHref}
              aria-disabled={page >= totalPages}
            >
              Trang sau
              <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}
