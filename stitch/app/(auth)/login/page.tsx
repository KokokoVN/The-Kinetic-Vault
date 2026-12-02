import Link from "next/link";
import type { Metadata } from "next";
import { login, verifyLoginOtpDetailed } from "@/lib/api";
import { cookies } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { LoginLiveForm } from "@/components/auth/login-live-form";
import { FloatingNotice } from "@/components/floating-notice";

export const metadata: Metadata = {
  title: "Đăng Nhập Tài Khoản",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string; detail?: string; role?: string; approved?: string; reset?: string; next?: string }>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const nextRaw = String(resolvedSearchParams?.next ?? "").trim();
  const safeNext =
    nextRaw.startsWith("/") && !nextRaw.startsWith("//") && !nextRaw.toLowerCase().startsWith("/admin")
      ? nextRaw
      : "";

  async function loginAction(prevState: any, formData: FormData) {
    "use server";
    const username = String(formData.get("username") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const otp = String(formData.get("otp") ?? "").trim();
    const deviceFingerprint = String(formData.get("deviceFingerprint") ?? "").trim();
    if (!username || (!password && !otp)) {
      return { error: "Vui lòng nhập đầy đủ thông tin đăng nhập." };
    }
    try {
      let res;
      if (otp) {
        const otpRes = await verifyLoginOtpDetailed({ identity: username, otp, deviceFingerprint });
        if (!otpRes.ok) {
          return { error: otpRes.message || "Mã OTP không hợp lệ hoặc đã hết hạn." };
        }
        res = otpRes.data;
      } else {
        res = await login(username, password, deviceFingerprint || undefined);
      }
      const jar = await cookies();
      jar.set("accessToken", res.accessToken, { httpOnly: true, path: "/" });
      jar.set("refreshToken", res.refreshToken, { httpOnly: true, path: "/" });
      const next = String(formData.get("next") ?? "").trim();
      const safe = next.startsWith("/") && !next.startsWith("//") && !next.toLowerCase().startsWith("/admin") ? next : "";
      redirect(safe || "/?notice=login_success");
    } catch (e: any) {
      if (e && typeof e === 'object' && 'digest' in e && typeof e.digest === 'string' && e.digest.startsWith('NEXT_REDIRECT')) {
        throw e;
      }
      unstable_rethrow(e);
      const message = e instanceof Error ? e.message : "LOGIN_UNKNOWN";
      if (message.startsWith("LOGIN_401")) return { error: "Sai tài khoản hoặc mật khẩu." };
      if (message.startsWith("LOGIN_403")) return { error: `Đăng nhập bị từ chối: ${message.slice(10, 100)}` };
      if (message.startsWith("LOGIN_423")) {
        const parts = message.split(":");
        const detailMsg = parts.length > 2 ? parts.slice(2).join(":") : (parts[1] || "Tài khoản bị khóa.");
        return { error: detailMsg };
      }
      if (message.startsWith("LOGIN_400")) return { error: "Yêu cầu đăng nhập không hợp lệ." };
      if (message.startsWith("LOGIN_428:LOGIN_2FA_REQUIRED")) redirect("/login/2fa-pending");
      if (message.startsWith("LOGIN_428")) redirect("/login/device-approval/pending");
      if (message.startsWith("LOGIN_NETWORK")) return { error: "Không kết nối được tới server (Lỗi mạng)." };
      return { error: "Đã xảy ra lỗi hệ thống khi đăng nhập. Vui lòng thử lại sau." };
    }
  }

  const error = String(resolvedSearchParams?.error ?? "").trim();
  const detail = String(resolvedSearchParams?.detail ?? "").trim();
  const role = String(resolvedSearchParams?.role ?? "").trim();
  const approved = String(resolvedSearchParams?.approved ?? "").trim() === "1";
  const reset = String(resolvedSearchParams?.reset ?? "").trim() === "1";

  let noticeMessage = "";
  let noticeVariant: "success" | "error" | "info" = "info";
  if (error === "401") noticeMessage = "Sai tài khoản hoặc mật khẩu.";
  else if (error === "400") noticeMessage = "Request login không hợp lệ.";
  else if (error === "403") noticeMessage = detail ? `Đăng nhập bị từ chối. Chi tiết: ${detail}` : "Đăng nhập bị từ chối.";
  else if (error === "locked") noticeMessage = detail ? detail : "Tài khoản bị khóa.";
  else if (error === "inactive") noticeMessage = "Tài khoản chưa được kích hoạt.";
  else if (error === "forbidden") noticeMessage = role ? `Tài khoản của bạn không có quyền vào trang quản trị (role hiện tại: ${role}).` : "Tài khoản của bạn không có quyền vào trang quản trị.";
  else if (error === "expired") noticeMessage = "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
  else if (error === "network") noticeMessage = "Không kết nối được tới backend (gateway).";
  else if (error === "500") noticeMessage = detail ? `Đăng nhập lỗi phía server. Chi tiết: ${detail}` : "Đăng nhập lỗi phía server.";
  else if (approved) noticeMessage = "Thiết bị đã được phê duyệt thành công. Bạn có thể đăng nhập ngay.";
  else if (reset) noticeMessage = "Đặt lại mật khẩu thành công. Bạn có thể đăng nhập với mật khẩu mới.";

  return (
    <div className="aurora-bg relative min-h-screen w-full text-slate-100 flex items-center justify-center p-4 sm:p-6 md:p-10 overflow-hidden font-sans dark">
      {noticeMessage ? <FloatingNotice message={noticeMessage} variant={noticeVariant} /> : null}

      {/* Dynamic Animated Liquid Prismatic Mesh */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="liquid-orb-slow absolute -top-[25%] -left-[10%] w-[720px] h-[720px] rounded-full bg-gradient-to-br from-blue-500/35 via-indigo-500/25 to-cyan-400/20 blur-[135px]" />
        <div className="liquid-orb-reverse absolute bottom-[5%] -right-[15%] w-[680px] h-[680px] rounded-full bg-gradient-to-tr from-cyan-500/30 via-sky-500/20 to-violet-500/25 blur-[140px]" />
      </div>

      {/* Main Spatial Liquid Glass Ultra Container Card */}
      <div className="liquid-glass-ultra relative z-10 w-full max-w-[1100px] grid grid-cols-1 lg:grid-cols-12 rounded-[2.75rem] !border-white/20 overflow-hidden">
        <div className="pointer-events-none absolute inset-x-12 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/75 to-transparent z-30" />

        {/* Left Side: Brand & Benefits Showcase */}
        <div className="lg:col-span-5 relative hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-blue-950/55 via-slate-950/45 to-indigo-950/55 border-r border-white/15 overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_30%_20%,rgba(59,130,246,0.15),transparent_50%)] pointer-events-none" />
          
          {/* Brand Header */}
          <div className="relative z-10">
            <Link href="/" className="inline-flex items-center gap-3.5 group">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-500 to-cyan-400 text-white shadow-lg shadow-blue-500/30 group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[28px] font-black">bolt</span>
              </div>
              <div>
                <span className="font-headline text-2xl font-black tracking-tight text-white block">Kinetic Vault</span>
                <span className="text-[11px] font-extrabold uppercase tracking-[0.3em] text-cyan-300 block">Hệ Thống Đăng Nhập</span>
              </div>
            </Link>
          </div>

          {/* Benefits Content */}
          <div className="relative z-10 my-auto py-8 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/10 border border-blue-500/30 px-3.5 py-1.5 text-xs font-bold text-cyan-300 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-cyan-400 animate-ping" />
              Bảo Mật Chuẩn Doanh Nghiệp
            </div>
            
            <h2 className="text-3xl xl:text-4xl font-black text-white tracking-tight leading-[1.2]">
              Chào Mừng Trở Lại <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-blue-400 to-indigo-300">Kinetic Vault</span>
            </h2>
            
            <p className="text-slate-300 text-sm leading-relaxed font-normal">
              Đăng nhập để tiếp tục quản lý đơn hàng, truy cập kho ưu đãi dành riêng cho bạn và tận hưởng các đặc quyền thành viên.
            </p>

            {/* Feature Cards */}
            <div className="pt-2 space-y-3">
              <div className="liquid-glass-card flex items-center gap-3 p-3.5 rounded-2xl">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/20 text-cyan-300 border border-cyan-400/25 relative z-10">
                  <span className="material-symbols-outlined text-[20px]">shield_lock</span>
                </div>
                <div className="relative z-10">
                  <h4 className="text-xs font-bold text-white">Xác Thực 2 Lớp (2FA)</h4>
                  <p className="text-[11px] text-slate-300/90">Mã hóa JWT & Fingerprint bảo vệ dữ liệu</p>
                </div>
              </div>

              <div className="liquid-glass-card flex items-center gap-3 p-3.5 rounded-2xl">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-400/25 relative z-10">
                  <span className="material-symbols-outlined text-[20px]">local_shipping</span>
                </div>
                <div className="relative z-10">
                  <h4 className="text-xs font-bold text-white">Theo Dõi Đơn Hàng Realtime</h4>
                  <p className="text-[11px] text-slate-300/90">Cập nhật tức thì lộ trình vận chuyển</p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Note */}
          <div className="relative z-10 pt-4 border-t border-white/15 flex items-center justify-between text-xs text-slate-300/80">
            <span>© 2026 The Kinetic Vault</span>
            <span className="flex items-center gap-1 text-emerald-400 font-semibold">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" /> Gateway Online
            </span>
          </div>
        </div>

        {/* Right Side: Form Container */}
        <div className="lg:col-span-7 p-6 sm:p-10 md:p-12 flex flex-col justify-center bg-slate-950/35">
          {/* Mobile Header Logo */}
          <div className="lg:hidden mb-8 flex items-center justify-between border-b border-slate-800 pb-5">
            <Link href="/" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md">
                <span className="material-symbols-outlined text-[22px]">bolt</span>
              </div>
              <span className="font-headline text-xl font-black text-white">Kinetic Vault</span>
            </Link>
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-300 bg-blue-950/60 px-2.5 py-1 rounded-full border border-blue-800/50">Đăng Nhập</span>
          </div>

          {/* Title Header */}
          <div className="mb-6">
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight mb-2">Đăng Nhập Tài Khoản</h1>
            <p className="text-slate-400 text-sm font-medium">Nhập thông tin xác thực để truy cập hệ thống</p>
          </div>

          {/* Live Form Component */}
          <LoginLiveForm 
            action={loginAction} 
            rememberContext="user" 
            extraFields={safeNext ? <input type="hidden" name="next" value={safeNext} /> : null} 
          />

          {/* Footer Navigation */}
          <div className="mt-8 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
            <div className="text-slate-400">
              Chưa có tài khoản từ trước?{" "}
              <Link className="font-bold text-cyan-400 hover:text-cyan-300 hover:underline transition-colors ml-1" href="/register">
                Tạo tài khoản mới
              </Link>
            </div>
            
            <Link 
              href="/admin/login" 
              className="inline-flex items-center gap-2 font-bold text-slate-200 hover:text-white liquid-glass-btn px-4 py-2 rounded-xl transition-all text-xs"
            >
              <span className="material-symbols-outlined text-[16px] text-blue-400">admin_panel_settings</span>
              Dành cho Quản Trị Viên
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
