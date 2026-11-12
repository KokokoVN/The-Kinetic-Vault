import Link from "next/link";

export default function AdminSalesDashboardPage() {
  return (
    <div className="w-full space-y-8 animate-in fade-in slide-in-from-bottom-3 duration-300 pb-16 text-slate-800 dark:text-zinc-100">
      {/* ==================== HERO HEADER CARD ==================== */}
      <section className="relative overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-[#0b0f19]/85 p-6 sm:p-10 shadow-sm dark:shadow-2xl backdrop-blur-2xl transition-colors">
        {/* Ambient Glowing Orbs */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-indigo-500/15 dark:bg-cyan-500/20 blur-[100px]" />
          <div className="absolute -right-20 -bottom-20 h-72 w-72 rounded-full bg-rose-500/15 dark:bg-purple-600/20 blur-[100px]" />
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 dark:border-cyan-500/30 bg-indigo-50/80 dark:bg-cyan-950/40 px-3.5 py-1 text-[11px] font-black uppercase tracking-[0.2em] text-indigo-700 dark:text-cyan-300 backdrop-blur-md shadow-xs">
                <span className="material-symbols-outlined text-[15px] material-filled">local_offer</span>
                Growth &amp; Marketing Engine
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/80 dark:bg-emerald-950/40 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                </span>
                Chiến dịch kích cầu kích hoạt
              </span>
            </div>

            <h1 className="mt-3.5 font-headline text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white drop-shadow-xs">
              Khuyến Mãi &amp; Marketing
            </h1>
            <p className="mt-2 max-w-2xl text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium leading-relaxed">
              Thiết lập chiến dịch giảm giá tự động, phát hành mã voucher tri ân khách hàng thân thiết và điều phối hệ thống banner trang chủ đa kênh.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/admin/sales/programs/new"
              className="group relative inline-flex items-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 px-5 py-3 text-xs font-black text-white shadow-[0_4px_20px_rgba(99,102,241,0.35)] ring-1 ring-white/30 transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_6px_28px_rgba(99,102,241,0.55)] active:scale-95"
            >
              <span className="material-symbols-outlined text-[19px] transition-transform duration-300 group-hover:rotate-90">add</span>
              <span>Tạo khuyến mãi mới</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ==================== MARKETING SUITE CARDS ==================== */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Card 1: Sale Programs */}
        <Link 
          href="/admin/sales/programs" 
          className="group relative flex flex-col justify-between overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#0b0f19]/90 p-8 shadow-sm dark:shadow-2xl backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:border-indigo-400/60 dark:hover:border-cyan-400/50"
        >
          {/* Subtle top ambient glow */}
          <div className="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-indigo-500/20 dark:bg-cyan-500/20 blur-2xl group-hover:scale-150 transition-transform duration-500" />

          <div>
            <div className="flex items-center justify-between mb-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white shadow-lg shadow-indigo-500/25 ring-1 ring-white/30 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                <span className="material-symbols-outlined text-[28px] material-filled">sell</span>
              </div>
              <span className="rounded-full bg-indigo-50 dark:bg-cyan-950/50 border border-indigo-200/80 dark:border-cyan-500/30 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-indigo-700 dark:text-cyan-300">
                Flash Sale
              </span>
            </div>

            <h2 className="font-headline text-2xl font-black text-slate-900 dark:text-white transition-colors group-hover:text-indigo-600 dark:group-hover:text-cyan-400">
              Chương trình Sale
            </h2>
            <p className="mt-3 text-xs sm:text-sm text-slate-500 dark:text-zinc-400 leading-relaxed font-medium">
              Thiết lập giảm giá trực tiếp theo tỷ lệ % hoặc số tiền cố định trên từng danh mục, thương hiệu với khung giờ vàng tự động kích hoạt.
            </p>
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-slate-100 dark:border-white/[0.06] pt-4 text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-cyan-400">
            <span>Quản lý chương trình</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 dark:bg-cyan-950/60 transition-transform group-hover:translate-x-1">
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </div>
          </div>
        </Link>

        {/* Card 2: Vouchers */}
        <Link 
          href="/admin/sales/vouchers" 
          className="group relative flex flex-col justify-between overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#0b0f19]/90 p-8 shadow-sm dark:shadow-2xl backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:border-emerald-400/60 dark:hover:border-emerald-400/50"
        >
          <div className="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-emerald-500/20 blur-2xl group-hover:scale-150 transition-transform duration-500" />

          <div>
            <div className="flex items-center justify-between mb-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25 ring-1 ring-white/30 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                <span className="material-symbols-outlined text-[28px] material-filled">redeem</span>
              </div>
              <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-500/30 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Coupons
              </span>
            </div>

            <h2 className="font-headline text-2xl font-black text-slate-900 dark:text-white transition-colors group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
              Mã Voucher Tri Ân
            </h2>
            <p className="mt-3 text-xs sm:text-sm text-slate-500 dark:text-zinc-400 leading-relaxed font-medium">
              Phát hành mã giảm giá độc quyền, kiểm soát lượt sử dụng, điều kiện giá trị đơn tối thiểu và tích hợp áp dụng mượt mà tại bước Checkout.
            </p>
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-slate-100 dark:border-white/[0.06] pt-4 text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            <span>Quản lý voucher</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/60 transition-transform group-hover:translate-x-1">
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </div>
          </div>
        </Link>

        {/* Card 3: Banners */}
        <Link 
          href="/admin/sales/banners" 
          className="group relative flex flex-col justify-between overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#0b0f19]/90 p-8 shadow-sm dark:shadow-2xl backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:border-amber-400/60 dark:hover:border-amber-400/50"
        >
          <div className="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-amber-500/20 blur-2xl group-hover:scale-150 transition-transform duration-500" />

          <div>
            <div className="flex items-center justify-between mb-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white shadow-lg shadow-amber-500/25 ring-1 ring-white/30 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                <span className="material-symbols-outlined text-[28px] material-filled">panorama</span>
              </div>
              <span className="rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-500/30 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
                Hero Slider
              </span>
            </div>

            <h2 className="font-headline text-2xl font-black text-slate-900 dark:text-white transition-colors group-hover:text-amber-600 dark:group-hover:text-amber-400">
              Banner Quảng Cáo
            </h2>
            <p className="mt-3 text-xs sm:text-sm text-slate-500 dark:text-zinc-400 leading-relaxed font-medium">
              Cấu hình các bộ banner slider trình chiếu trên Storefront, liên kết điều hướng sản phẩm nổi bật và tùy biến thứ tự hiển thị ưu tiên.
            </p>
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-slate-100 dark:border-white/[0.06] pt-4 text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
            <span>Quản lý banner</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 dark:bg-amber-950/60 transition-transform group-hover:translate-x-1">
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
