import { getAdminSession } from "@/lib/auth-server";
import { formatWebActivityTime, listWebActivityRecent } from "@/lib/api";
import { ActivityLogListClient } from "@/components/activity-log-list-client";

export default async function ActivityLogPage() {
  const session = await getAdminSession();
  const { logs, unauthorized, otherFetchFailure } = await listWebActivityRecent(150, {
    accessToken: session.token,
  });
  const total = logs.length;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-3 duration-300 pb-16 text-slate-800 dark:text-zinc-100">
      {/* ==================== HERO HEADER CARD ==================== */}
      <section className="relative overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-[#0b0f19]/85 p-6 sm:p-10 shadow-sm dark:shadow-2xl backdrop-blur-2xl transition-colors">
        {/* Background Decorative Elements */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-indigo-500/15 dark:bg-cyan-500/20 blur-[100px]" />
          <div className="absolute -right-20 -bottom-20 h-72 w-72 rounded-full bg-blue-500/15 dark:bg-indigo-600/20 blur-[100px]" />
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 dark:border-cyan-500/30 bg-indigo-50/80 dark:bg-cyan-950/40 px-3.5 py-1 text-[11px] font-black uppercase tracking-[0.2em] text-indigo-700 dark:text-cyan-300 backdrop-blur-md shadow-xs">
                <span className="material-symbols-outlined text-[15px] material-filled">history</span>
                Audit Trail &amp; Telemetry
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/80 dark:bg-emerald-950/40 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                </span>
                Ghi nhận tự động
              </span>
            </div>

            <h1 className="mt-3.5 font-headline text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white drop-shadow-xs">
              Nhật Ký Hoạt Động
            </h1>
            <p className="mt-2.5 max-w-2xl text-xs sm:text-sm font-medium text-slate-500 dark:text-zinc-400 leading-relaxed">
              Theo dõi lịch sử truy cập, thay đổi danh mục, thao tác cập nhật sản phẩm và biến động hệ thống qua cổng microservice{" "}
              <span className="font-mono text-xs font-bold text-indigo-600 dark:text-cyan-400">activity-log-service</span>.
            </p>
          </div>
          
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-4 py-3 shadow-xs backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 shadow-xs">
                <span className="material-symbols-outlined text-[22px]">schedule</span>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">Gần nhất</p>
                <p className="font-headline text-xs font-black text-slate-900 dark:text-white">
                  {total > 0 ? formatWebActivityTime(logs[0]?.createdAt) : "Chưa có bản ghi"}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-4 py-3 shadow-xs backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 shadow-xs">
                <span className="material-symbols-outlined text-[22px]">history_edu</span>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">Dòng hiển thị</p>
                <p className="font-headline text-2xl font-black text-slate-900 dark:text-white">{total}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pro Tip Callout */}
      <div className="flex items-start gap-3 rounded-2xl border border-indigo-200/80 dark:border-cyan-500/30 bg-indigo-50/70 dark:bg-cyan-950/20 p-4 shadow-xs backdrop-blur-md">
        <span className="material-symbols-outlined text-indigo-600 dark:text-cyan-400 mt-0.5 text-xl">tips_and_updates</span>
        <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-zinc-300 leading-relaxed">
          <strong className="text-slate-900 dark:text-white font-bold">Gợi ý kiểm toán:</strong> Mọi thao tác thêm/sửa/xóa sản phẩm, danh mục, đơn hàng đều tự động phát sinh log sự kiện tương ứng như <code className="rounded-md border border-indigo-200/60 dark:border-cyan-500/30 bg-white/80 dark:bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-indigo-700 dark:text-cyan-300 font-bold">CATEGORY_DELETE</code> hoặc <code className="rounded-md border border-indigo-200/60 dark:border-cyan-500/30 bg-white/80 dark:bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-indigo-700 dark:text-cyan-300 font-bold">PRODUCT_UPDATE</code>.
        </p>
      </div>

      <ActivityLogListClient logs={logs} />

      {unauthorized && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 backdrop-blur-md">
          <span className="material-symbols-outlined text-rose-500 text-xl">gpp_bad</span>
          <p className="text-xs sm:text-sm font-medium text-rose-800 dark:text-rose-200 leading-relaxed">
            Gateway trả <strong>401 Unauthorized</strong> cho <code className="rounded bg-black/10 dark:bg-black/30 px-1.5 py-0.5 text-rose-800 dark:text-rose-300">/api/activity/recent</code> — endpoint này yêu cầu access token còn hạn. Vui lòng đăng xuất rồi đăng nhập lại nếu phiên hết hạn.
          </p>
        </div>
      )}
      
      {otherFetchFailure && !unauthorized && (
        <div className="flex items-start gap-3 rounded-2xl border border-orange-500/30 bg-orange-500/10 p-5 backdrop-blur-md">
          <span className="material-symbols-outlined text-orange-500 text-xl">cloud_off</span>
          <p className="text-xs sm:text-sm font-medium text-orange-800 dark:text-orange-200 leading-relaxed">
            Không thể nạp dữ liệu từ gateway (lỗi mạng hoặc service chưa sẵn sàng). Vui lòng đảm bảo Eureka và gateway ở cổng <code className="rounded bg-black/10 dark:bg-black/30 px-1.5 py-0.5 text-orange-800 dark:text-orange-300">:8900</code> đang hoạt động.
          </p>
        </div>
      )}
      
      {total === 0 && !unauthorized && !otherFetchFailure && (
        <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-slate-200 dark:border-white/10 bg-white/50 dark:bg-[#0b0f19]/50 py-16 text-center backdrop-blur-md">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-white/5 text-slate-400 dark:text-zinc-500">
            <span className="material-symbols-outlined text-3xl">history_toggle_off</span>
          </div>
          <div>
            <h3 className="font-headline text-base font-bold text-slate-900 dark:text-white">Chưa có bản ghi hoạt động nào</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400 max-w-md mx-auto">
              Khi bạn thực hiện các thao tác quản trị trên giao diện, lịch sử hành động sẽ được lưu vết tức thì tại đây.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
