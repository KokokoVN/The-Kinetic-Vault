import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth-server";
import { listAdminUsers, updateAdminUserRole, unlockAdminUser, type AdminUserBrief } from "@/lib/api";
import { SoftNavigateForm } from "@/components/soft-navigate-form";
import { AutoSubmitSelect } from "@/components/auto-submit-select";

export const dynamic = "force-dynamic";

function formatDisplayDate(dateInput: any): string {
  if (!dateInput) return "Chưa có";
  try {
    let d: Date;
    if (Array.isArray(dateInput)) {
      const [y, m, day, h = 0, mn = 0, s = 0] = dateInput;
      d = new Date(y, m - 1, day, h, mn, s);
    } else {
      d = new Date(dateInput);
    }
    return d.toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (err) {
    return String(dateInput);
  }
}

type PageSearchParams = Record<string, string | string[] | undefined>;

function asText(raw: string | string[] | undefined): string {
  return Array.isArray(raw) ? String(raw[0] ?? "") : String(raw ?? "");
}

function clamp(raw: string, fallback: number, min: number, max: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

function queryString(params: Record<string, string | number | null | undefined>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v == null) continue;
    const s = String(v).trim();
    if (!s) continue;
    p.set(k, s);
  }
  return p.toString();
}

function roleTone(roleName: string): string {
  if (roleName === "ROLE_SUPER_ADMIN") return "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200/80 dark:border-purple-500/30";
  if (roleName === "ROLE_ADMIN") return "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-500/30";
  if (roleName === "ROLE_STAFF") return "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-500/30";
  return "bg-indigo-50 dark:bg-cyan-950/40 text-indigo-700 dark:text-cyan-300 border-indigo-200/80 dark:border-cyan-500/30";
}

function membershipTone(level: string): string {
  switch (level.toUpperCase()) {
    case "BRONZE": return "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300/80 dark:border-amber-600/30";
    case "SILVER": return "bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 border-slate-300 dark:border-zinc-700";
    case "GOLD": return "bg-yellow-50 dark:bg-yellow-950/40 text-yellow-800 dark:text-yellow-300 border-yellow-400/80 dark:border-yellow-500/30";
    case "PLATINUM": return "bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border-teal-300/80 dark:border-teal-500/30";
    case "DIAMOND": return "bg-gradient-to-r from-indigo-50 to-cyan-50 dark:from-indigo-950/50 dark:to-cyan-950/50 text-indigo-700 dark:text-cyan-300 border-indigo-300/80 dark:border-cyan-400/40 shadow-xs";
    default: return "bg-slate-50 dark:bg-white/[0.04] text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-white/10";
  }
}

function isLocked(user: AdminUserBrief): boolean {
  if (!user.lockoutEndTime) return false;
  let lockEndMs = 0;
  if (Array.isArray(user.lockoutEndTime)) {
    const [y, m, d, h = 0, mn = 0, s = 0] = user.lockoutEndTime;
    lockEndMs = new Date(y, m - 1, d, h, mn, s).getTime();
  } else {
    lockEndMs = new Date(user.lockoutEndTime).getTime();
  }
  return lockEndMs > Date.now();
}

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams?: Promise<PageSearchParams>;
}) {
  const session = await getAdminSession();
  if (!session.token) redirect("/login?error=expired");

  const sp = (await searchParams) ?? {};
  const q = asText(sp.q).trim();
  const filterRole = asText(sp.role).trim();
  const filterStatus = asText(sp.status).trim();
  const success = asText(sp.success).trim();
  const error = asText(sp.error).trim();
  const pageSize = clamp(asText(sp.pageSize), 20, 5, 100);
  const page = clamp(asText(sp.page), 1, 1, 10_000);

  const users = await listAdminUsers({ accessToken: session.token });
  
  let adminsCount = 0;
  let staffCount = 0;
  let lockedCount = 0;

  const rows = users.filter((u) => {
    const rName = String(u.role?.roleName ?? "ROLE_USER").toUpperCase();
    if (rName === "ROLE_ADMIN") adminsCount++;
    if (rName === "ROLE_STAFF") staffCount++;
    if (isLocked(u)) lockedCount++;

    if (q) {
      const haystack = [u.userName, u.email, u.phoneNumber, String(u.id ?? ""), rName]
        .map((x) => String(x ?? "").toLowerCase())
        .join(" ");
      if (!haystack.includes(q.toLowerCase())) return false;
    }
    
    if (filterRole && filterRole !== "ALL") {
      if (rName !== filterRole) return false;
    }

    if (filterStatus && filterStatus !== "ALL") {
      const locked = isLocked(u);
      if (filterStatus === "LOCKED" && !locked) return false;
      if (filterStatus === "ACTIVE" && (!u.activated || locked)) return false;
      if (filterStatus === "INACTIVE" && (u.activated)) return false;
    }

    return true;
  });

  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const pageRows = rows.slice(start, start + pageSize);

  async function updateRoleAction(formData: FormData) {
    "use server";
    const session2 = await getAdminSession();
    if (!session2.token) redirect("/login?error=expired");
    const userId = Number(formData.get("userId"));
    const roleName = String(formData.get("roleName") ?? "").trim().toUpperCase();
    const q2 = String(formData.get("q") ?? "").trim();
    const role2 = String(formData.get("role") ?? "").trim();
    const status2 = String(formData.get("status") ?? "").trim();
    const page2 = clamp(String(formData.get("page") ?? "1"), 1, 1, 10_000);
    const pageSize2 = clamp(String(formData.get("pageSize") ?? "20"), 20, 5, 100);
    if (!Number.isFinite(userId) || userId <= 0 || !roleName) {
      redirect(`/admin/customers?${queryString({ q: q2, role: role2, status: status2, page: page2, pageSize: pageSize2, error: "validation" })}`);
    }

    const allUsers = await listAdminUsers({ accessToken: session2.token });
    const targetUser = allUsers.find(u => u.id === userId);
    if (targetUser && targetUser.userName === session2.username) {
      redirect(`/admin/customers?${queryString({ q: q2, role: role2, status: status2, page: page2, pageSize: pageSize2, error: "self_role" })}`);
    }

    const updated = await updateAdminUserRole(
      userId,
      { roleName, performedBy: session2.username ?? "admin" },
      { accessToken: session2.token },
    );
    if (!updated) {
      redirect(`/admin/customers?${queryString({ q: q2, role: role2, status: status2, page: page2, pageSize: pageSize2, error: "update" })}`);
    }
    revalidatePath("/admin/customers");
    redirect(`/admin/customers?${queryString({ q: q2, role: role2, status: status2, page: page2, pageSize: pageSize2, success: "role" })}`);
  }

  async function unlockAction(formData: FormData) {
    "use server";
    const session2 = await getAdminSession();
    if (!session2.token) redirect("/login?error=expired");
    const userId = Number(formData.get("userId"));
    const q2 = String(formData.get("q") ?? "").trim();
    const role2 = String(formData.get("role") ?? "").trim();
    const status2 = String(formData.get("status") ?? "").trim();
    const page2 = clamp(String(formData.get("page") ?? "1"), 1, 1, 10_000);
    const pageSize2 = clamp(String(formData.get("pageSize") ?? "20"), 20, 5, 100);
    
    if (!Number.isFinite(userId) || userId <= 0) {
       redirect(`/admin/customers?${queryString({ q: q2, role: role2, status: status2, page: page2, pageSize: pageSize2, error: "validation" })}`);
    }
    
    const unlocked = await unlockAdminUser(userId, { accessToken: session2.token });
    if (!unlocked) {
      redirect(`/admin/customers?${queryString({ q: q2, role: role2, status: status2, page: page2, pageSize: pageSize2, error: "unlock" })}`);
    }
    revalidatePath("/admin/customers");
    redirect(`/admin/customers?${queryString({ q: q2, role: role2, status: status2, page: page2, pageSize: pageSize2, success: "unlock" })}`);
  }

  const prevHref = `/admin/customers?${queryString({ q, role: filterRole, status: filterStatus, pageSize, page: Math.max(1, safePage - 1) })}`;
  const nextHref = `/admin/customers?${queryString({ q, role: filterRole, status: filterStatus, pageSize, page: Math.min(totalPages, safePage + 1) })}`;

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
                <span className="material-symbols-outlined text-[15px] material-filled">group</span>
                User Vault & RBAC
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/80 dark:bg-emerald-950/40 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                </span>
                Xác thực tập trung
              </span>
            </div>

            <h1 className="mt-3.5 font-headline text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white drop-shadow-xs">
              Quản Lý Khách Hàng
            </h1>
            <p className="mt-2 max-w-2xl text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium leading-relaxed">
              Kiểm soát thông tin hồ sơ, phân quyền truy cập quản trị, cấp bậc thành viên VIP và giám sát bảo mật tài khoản người dùng toàn sàn.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-4 py-3 shadow-xs backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-cyan-400 shadow-xs">
                <span className="material-symbols-outlined text-[22px]">group</span>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">Tổng tài khoản</p>
                <p className="font-headline text-2xl font-black text-slate-900 dark:text-white">{users.length.toLocaleString("vi-VN")}</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-4 py-3 shadow-xs backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 shadow-xs">
                <span className="material-symbols-outlined text-[22px]">shield_person</span>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">Ban quản trị</p>
                <p className="font-headline text-2xl font-black text-cyan-600 dark:text-cyan-400">{(adminsCount + staffCount).toLocaleString("vi-VN")}</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-4 py-3 shadow-xs backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 shadow-xs">
                <span className="material-symbols-outlined text-[22px]">lock</span>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">Bị tạm khóa</p>
                <p className="font-headline text-2xl font-black text-rose-600 dark:text-rose-400">{lockedCount.toLocaleString("vi-VN")}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== ACTION NOTICES ==================== */}
      {success === "role" && (
        <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/80 dark:bg-emerald-950/40 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5 shadow-xs backdrop-blur-md">
          <span className="material-symbols-outlined text-emerald-600 dark:text-emerald-400 text-lg">check_circle</span>
          Đã cập nhật phân quyền tài khoản thành công!
        </div>
      )}
      {success === "unlock" && (
        <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/80 dark:bg-emerald-950/40 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5 shadow-xs backdrop-blur-md">
          <span className="material-symbols-outlined text-emerald-600 dark:text-emerald-400 text-lg">lock_open</span>
          Đã mở khóa đăng nhập cho tài khoản thành công!
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-rose-200/80 dark:border-rose-500/30 bg-rose-50/80 dark:bg-rose-950/40 px-4 py-3 text-xs sm:text-sm font-semibold text-rose-800 dark:text-rose-300 flex items-center gap-2.5 shadow-xs backdrop-blur-md">
          <span className="material-symbols-outlined text-rose-600 dark:text-rose-400 text-lg">error</span>
          {error === "self_role" ? "Bạn không thể tự hạ quyền của tài khoản chính mình đang đăng nhập." : `Thao tác thất bại: ${error}`}
        </div>
      )}

      {/* ==================== FILTER COMMAND CENTER ==================== */}
      <section className="relative overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-[#0b0f19]/85 p-6 sm:p-8 shadow-sm dark:shadow-2xl backdrop-blur-2xl">
        <SoftNavigateForm actionPath="/admin/customers" className="grid gap-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">
              Tìm kiếm tài khoản
            </label>
            <div className="relative mt-2">
              <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-slate-400 dark:text-zinc-500">
                <span className="material-symbols-outlined text-[20px]">search</span>
              </span>
              <input
                name="q"
                defaultValue={q}
                placeholder="Tên đăng nhập, email, SĐT, User ID..."
                className="h-12 w-full rounded-2xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04] pl-11 pr-4 text-xs font-semibold text-slate-900 dark:text-white outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-indigo-500/80 focus:bg-white dark:focus:bg-[#0f1424] focus:shadow-[0_0_20px_rgba(99,102,241,0.2)]"
              />
            </div>
          </div>
          
          <div className="md:col-span-3">
            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">
              Phân quyền Role
            </label>
            <div className="group relative mt-2">
              <select
                name="role"
                defaultValue={filterRole}
                className="h-12 w-full appearance-none rounded-2xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04] px-4 pr-10 text-xs font-semibold text-slate-900 dark:text-white outline-none transition-all hover:bg-slate-100/80 dark:hover:bg-white/[0.06] focus:border-indigo-500/80 focus:bg-white dark:focus:bg-[#0f1424] focus:shadow-[0_0_20px_rgba(99,102,241,0.2)]"
              >
                <option value="ALL">Tất cả vai trò</option>
                <option value="ROLE_USER">Khách hàng (USER)</option>
                <option value="ROLE_STAFF">Nhân viên (STAFF)</option>
                <option value="ROLE_ADMIN">Quản trị viên (ADMIN)</option>
                <option value="ROLE_SUPER_ADMIN">Super Admin (VIP)</option>
              </select>
              <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-slate-400 dark:text-zinc-500 transition-transform group-hover:translate-y-0.5">
                <span className="material-symbols-outlined text-[20px]">keyboard_arrow_down</span>
              </span>
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">
              Trạng thái
            </label>
            <div className="group relative mt-2">
              <select
                name="status"
                defaultValue={filterStatus}
                className="h-12 w-full appearance-none rounded-2xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04] px-4 pr-10 text-xs font-semibold text-slate-900 dark:text-white outline-none transition-all hover:bg-slate-100/80 dark:hover:bg-white/[0.06] focus:border-indigo-500/80 focus:bg-white dark:focus:bg-[#0f1424] focus:shadow-[0_0_20px_rgba(99,102,241,0.2)]"
              >
                <option value="ALL">Tất cả</option>
                <option value="ACTIVE">Đang hoạt động</option>
                <option value="LOCKED">Đang bị khóa</option>
                <option value="INACTIVE">Chưa kích hoạt</option>
              </select>
              <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-slate-400 dark:text-zinc-500 transition-transform group-hover:translate-y-0.5">
                <span className="material-symbols-outlined text-[20px]">keyboard_arrow_down</span>
              </span>
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-400">
              Hiển thị
            </label>
            <div className="group relative mt-2">
              <select
                name="pageSize"
                defaultValue={String(pageSize)}
                className="h-12 w-full appearance-none rounded-2xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04] px-4 pr-10 text-xs font-semibold text-slate-900 dark:text-white outline-none transition-all hover:bg-slate-100/80 dark:hover:bg-white/[0.06] focus:border-indigo-500/80 focus:bg-white dark:focus:bg-[#0f1424] focus:shadow-[0_0_20px_rgba(99,102,241,0.2)]"
              >
                {[10, 20, 50, 100].map((sz) => (
                  <option key={sz} value={sz}>
                    {sz} / trang
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-slate-400 dark:text-zinc-500 transition-transform group-hover:translate-y-0.5">
                <span className="material-symbols-outlined text-[20px]">keyboard_arrow_down</span>
              </span>
            </div>
          </div>
          
          <input type="hidden" name="page" value="1" />

          <div className="flex items-center gap-3 md:col-span-12 mt-1">
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 px-6 text-xs font-black text-white shadow-[0_4px_18px_rgba(99,102,241,0.38)] ring-1 ring-white/30 transition-all hover:scale-[1.02] hover:shadow-[0_6px_25px_rgba(99,102,241,0.55)] active:scale-95"
            >
              <span className="material-symbols-outlined text-[18px]">filter_alt</span>
              Lọc Danh Sách
            </button>

            <Link
              href="/admin/customers"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] px-5 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">restart_alt</span>
              Đặt lại
            </Link>
          </div>
        </SoftNavigateForm>
      </section>

      {/* ==================== DATA TABLE ==================== */}
      <section className="overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#0b0f19]/90 shadow-sm dark:shadow-2xl backdrop-blur-2xl transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left whitespace-nowrap">
            <thead>
              <tr className="border-b border-slate-100 dark:border-white/[0.06] bg-slate-50/80 dark:bg-white/[0.02]">
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-zinc-500">Người dùng</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-zinc-500">Thông tin liên hệ</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-zinc-500">Hạng VIP</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-zinc-500">Trạng thái</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-zinc-500">Chi tiêu tích lũy</th>
                <th className="px-6 py-4 text-right text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-zinc-500">Phân quyền & Tác vụ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
              {pageRows.map((u: AdminUserBrief, idx) => {
                const roleName = String(u.role?.roleName ?? "ROLE_USER").toUpperCase();
                const locked = isLocked(u);
                const memberLevel = u.membershipLevel ?? "NEW";
                
                return (
                  <tr
                    key={String(u.id ?? `row-${idx}`)}
                    className="group hover:bg-slate-50/80 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    {/* User profile */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-500/20 to-cyan-500/20 text-indigo-700 dark:text-cyan-300 font-headline font-black text-sm border border-indigo-200/50 dark:border-cyan-500/30 shadow-xs">
                          {u.userName ? u.userName.charAt(0).toUpperCase() : "?"}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <Link
                            href={`/admin/customers/${encodeURIComponent(String(u.id ?? ""))}`}
                            className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors inline-flex items-center gap-1.5"
                          >
                            <span>{u.userName ?? "—"}</span>
                            <span className="material-symbols-outlined text-[13px] opacity-0 group-hover:opacity-100 transition-opacity">
                              north_east
                            </span>
                          </Link>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="font-mono text-[10px] text-slate-400 dark:text-zinc-500">
                              UID #{u.id ?? "—"}
                            </span>
                            <span className={`inline-flex rounded-full border px-2 py-0.5 text-[9px] font-black uppercase tracking-wider ${roleTone(roleName)}`}>
                              {roleName.replace("ROLE_", "")}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Contact */}
                    <td className="px-6 py-4 text-xs">
                      <div className="flex flex-col gap-1">
                        <span className="text-slate-700 dark:text-zinc-300 font-semibold flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[14px] text-slate-400">mail</span>
                          {u.email ?? "Chưa cập nhật"}
                        </span>
                        <span className="text-slate-400 dark:text-zinc-500 text-[11px] flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[14px] text-slate-400">phone</span>
                          {u.phoneNumber ?? "Chưa cập nhật"}
                        </span>
                      </div>
                    </td>

                    {/* VIP Membership */}
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-wider shadow-xs ${membershipTone(memberLevel)}`}>
                        <span className="material-symbols-outlined text-[13px]">stars</span>
                        {memberLevel}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        {locked ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 dark:bg-rose-950/40 px-2.5 py-0.5 text-[10.5px] font-black text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-500/30 w-max shadow-xs">
                            <span className="material-symbols-outlined text-[13px]">lock</span>
                            Bị khóa
                          </span>
                        ) : u.activated ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 text-[10.5px] font-black text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30 w-max shadow-xs">
                            <span className="material-symbols-outlined text-[13px]">check_circle</span>
                            Kích hoạt
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-white/[0.05] px-2.5 py-0.5 text-[10.5px] font-semibold text-slate-500 dark:text-zinc-400 border border-slate-200/80 dark:border-white/10 w-max">
                            <span className="material-symbols-outlined text-[13px]">schedule</span>
                            Chờ kích hoạt
                          </span>
                        )}
                        <span className="text-[10px] text-slate-400 dark:text-zinc-500">
                          {u.lastLoginAt ? `Đăng nhập: ${formatDisplayDate(u.lastLoginAt)}` : "Chưa từng đăng nhập"}
                        </span>
                      </div>
                    </td>

                    {/* Spending */}
                    <td className="px-6 py-4">
                      <p className="font-headline text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                        {Number(u.totalSpent ?? 0).toLocaleString("vi-VN")} ₫
                      </p>
                      <p className="text-[10px] text-slate-400 dark:text-zinc-500 font-medium">
                        {u.completedOrdersCount ?? 0} đơn hoàn tất
                      </p>
                    </td>

                    {/* Actions & Role Switcher */}
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2 items-center">
                        {locked && (
                          <form action={unlockAction}>
                            <input type="hidden" name="userId" value={String(u.id ?? "")} />
                            <input type="hidden" name="q" value={q} />
                            <input type="hidden" name="role" value={filterRole} />
                            <input type="hidden" name="status" value={filterStatus} />
                            <input type="hidden" name="page" value={String(safePage)} />
                            <input type="hidden" name="pageSize" value={String(pageSize)} />
                            <button
                              type="submit"
                              className="h-8 w-8 rounded-xl flex items-center justify-center bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200/80 dark:border-rose-500/30 transition-all shadow-xs"
                              title="Mở khóa tài khoản ngay"
                            >
                              <span className="material-symbols-outlined text-[16px]">lock_open</span>
                            </button>
                          </form>
                        )}
                        
                        <form action={updateRoleAction} className="flex items-center gap-2">
                          <input type="hidden" name="userId" value={String(u.id ?? "")} />
                          <input type="hidden" name="q" value={q} />
                          <input type="hidden" name="role" value={filterRole} />
                          <input type="hidden" name="status" value={filterStatus} />
                          <input type="hidden" name="page" value={String(safePage)} />
                          <input type="hidden" name="pageSize" value={String(pageSize)} />
                          <div className="relative">
                            <AutoSubmitSelect
                              name="roleName"
                              defaultValue={roleName}
                              disabled={u.userName === session.username}
                              className={`h-8 rounded-xl border border-slate-200/90 dark:border-white/10 bg-slate-50/90 dark:bg-white/[0.04] px-2.5 pr-7 text-[11px] font-black outline-none transition-all hover:border-indigo-400 focus:border-indigo-500 appearance-none text-slate-700 dark:text-zinc-200 shadow-xs ${
                                u.userName === session.username ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
                              }`}
                            >
                              <option value="ROLE_USER">USER</option>
                              <option value="ROLE_STAFF">STAFF</option>
                              <option value="ROLE_ADMIN">ADMIN</option>
                              <option value="ROLE_SUPER_ADMIN">SUPER_ADMIN</option>
                            </AutoSubmitSelect>
                            <span className="material-symbols-outlined absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none text-[16px] text-slate-400">
                              unfold_more
                            </span>
                          </div>
                        </form>

                        <Link
                          href={`/admin/customers/${encodeURIComponent(String(u.id ?? ""))}`}
                          className="h-8 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 px-3.5 text-[11px] font-black text-white hover:scale-105 active:scale-95 shadow-xs transition-all inline-flex items-center justify-center whitespace-nowrap"
                        >
                          Chi tiết
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {pageRows.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-white/5 text-slate-400 dark:text-zinc-500">
              <span className="material-symbols-outlined text-3xl">search_off</span>
            </div>
            <p className="mt-3 text-base font-bold text-slate-900 dark:text-white">Không tìm thấy tài khoản nào</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">Vui lòng điều chỉnh lại bộ lọc tìm kiếm hoặc từ khóa tra cứu.</p>
          </div>
        )}
      </section>

      {/* ==================== PAGINATION BAR ==================== */}
      <section className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-[#0b0f19]/85 p-4 shadow-xs backdrop-blur-2xl">
        <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 pl-2">
          Trang <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-lg bg-indigo-500/10 dark:bg-cyan-400/10 px-2 font-black text-indigo-700 dark:text-cyan-300 border border-indigo-500/20 dark:border-cyan-400/20">{safePage}</span> / <strong className="text-slate-900 dark:text-white">{totalPages}</strong> · Tổng cộng <strong className="text-indigo-600 dark:text-cyan-400">{total.toLocaleString("vi-VN")}</strong> tài khoản
        </p>
        <div className="flex items-center gap-2">
          <Link
            href={prevHref}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border px-4 text-xs font-bold transition-all ${
              safePage <= 1
                ? "pointer-events-none border-slate-200/50 dark:border-white/5 bg-slate-100/50 dark:bg-white/[0.02] text-slate-400 dark:text-zinc-600 opacity-60"
                : "border-slate-200/90 dark:border-white/10 bg-white/80 dark:bg-white/[0.05] text-slate-700 dark:text-zinc-200 hover:border-indigo-400/60 hover:bg-indigo-50/70 hover:text-indigo-600 dark:hover:border-cyan-400/50 dark:hover:bg-cyan-500/10 dark:hover:text-cyan-300 active:scale-95 shadow-xs"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">chevron_left</span>
            Trang trước
          </Link>
          <Link
            href={nextHref}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border px-4 text-xs font-bold transition-all ${
              safePage >= totalPages
                ? "pointer-events-none border-slate-200/50 dark:border-white/5 bg-slate-100/50 dark:bg-white/[0.02] text-slate-400 dark:text-zinc-600 opacity-60"
                : "border-slate-200/90 dark:border-white/10 bg-white/80 dark:bg-white/[0.05] text-slate-700 dark:text-zinc-200 hover:border-indigo-400/60 hover:bg-indigo-50/70 hover:text-indigo-600 dark:hover:border-cyan-400/50 dark:hover:bg-cyan-500/10 dark:hover:text-cyan-300 active:scale-95 shadow-xs"
            }`}
          >
            Trang sau
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
