import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { approveDeviceByToken } from "@/lib/api";

export const metadata: Metadata = {
  title: "Phê Duyệt Thiết Bị Đăng Nhập",
};

export default async function DeviceApprovalPage({
  searchParams,
}: {
  searchParams?: Promise<{ token?: string; done?: string; ok?: string }>;
}) {
  const sp = searchParams ? await searchParams : undefined;
  const token = String(sp?.token ?? "").trim();
  const done = String(sp?.done ?? "").trim() === "1";
  const ok = String(sp?.ok ?? "").trim() === "1";

  async function submitDecision(formData: FormData) {
    "use server";
    const t = String(formData.get("token") ?? "").trim();
    const decision = String(formData.get("decision") ?? "").trim();
    if (!t) {
      redirect("/login/device-approval?done=1&ok=0");
    }
    try {
      await approveDeviceByToken(t, decision === "yes");
      redirect(`/login/device-approval?done=1&ok=${decision === "yes" ? "1" : "0"}`);
    } catch {
      redirect("/login/device-approval?done=1&ok=0");
    }
  }

  return (
    <div className="dark aurora-bg relative min-h-screen w-full bg-slate-950/90 text-slate-100 flex items-center justify-center p-4 sm:p-6 md:p-10 overflow-hidden font-sans">
      {/* Ambient Glowing Orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="liquid-orb-slow absolute -top-40 -left-40 h-[600px] w-[600px] rounded-full bg-gradient-to-tr from-cyan-500/20 via-indigo-600/15 to-blue-500/15 blur-[140px]" />
        <div className="liquid-orb-reverse absolute -bottom-40 -right-40 h-[600px] w-[600px] rounded-full bg-gradient-to-bl from-indigo-500/20 via-purple-600/15 to-cyan-500/15 blur-[140px]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff06_1px,transparent_1px),linear-gradient(to_bottom,#ffffff06_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]" />
      </div>

      <div className="relative z-10 w-full max-w-md rounded-[2.5rem] liquid-glass-ultra p-8 sm:p-10 space-y-6 overflow-hidden">
        <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent" />
        <div className="text-center space-y-2">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 via-blue-600 to-cyan-400 text-white shadow-xl shadow-indigo-500/25 ring-1 ring-white/30">
            <span className="material-symbols-outlined text-[32px]">devices</span>
          </div>
          <p className="text-[11px] font-black uppercase tracking-[0.24em] text-cyan-400">Bảo mật tài khoản</p>
          <h1 className="font-headline text-2xl sm:text-3xl font-black text-white tracking-tight">Xác Nhận Thiết Bị Mới</h1>
        </div>

        {!done ? (
          <>
            <p className="text-sm text-slate-300 text-center leading-relaxed">
              Hệ thống phát hiện yêu cầu đăng nhập từ thiết bị lạ. Đây có phải là bạn không?
            </p>
            <form action={submitDecision} className="grid grid-cols-2 gap-3 pt-2">
              <input type="hidden" name="token" value={token} />
              <button
                type="submit"
                name="decision"
                value="yes"
                className="flex items-center justify-center gap-1.5 rounded-2xl liquid-glass-btn-primary py-3.5 text-sm font-black text-white transition-all hover:scale-[1.02] active:scale-95"
              >
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
                <span>Phải, là tôi</span>
              </button>
              <button
                type="submit"
                name="decision"
                value="no"
                className="flex items-center justify-center gap-1.5 rounded-2xl liquid-glass-btn py-3.5 text-sm font-bold text-slate-200 transition-all hover:bg-rose-950/60 hover:border-rose-500/40 hover:text-rose-200"
              >
                <span className="material-symbols-outlined text-[18px]">block</span>
                <span>Không phải tôi</span>
              </button>
            </form>
          </>
        ) : (
          <div className="space-y-5 text-center">
            <div
              className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border ${
                ok
                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                  : "bg-amber-500/15 border-amber-500/30 text-amber-400"
              }`}
            >
              <span className="material-symbols-outlined text-[28px]">{ok ? "verified" : "gpp_maybe"}</span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {ok
                ? "Thiết bị đã được phê duyệt. Bạn có thể quay lại thiết bị vừa đăng nhập và bấm đăng nhập lại."
                : "Yêu cầu đã bị từ chối hoặc liên kết không còn hiệu lực."}
            </p>
            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl liquid-glass-btn-primary py-3.5 text-sm font-black text-white transition-all hover:scale-[1.01]"
            >
              <span className="material-symbols-outlined text-[18px]">login</span>
              <span>Về trang đăng nhập</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
