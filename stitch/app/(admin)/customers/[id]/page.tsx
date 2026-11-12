import Link from "next/link";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth-server";
import { 
  getAdminUserProfile, 
  listAdminOrders, 
  listAdminUserDevices, 
  listAdminUserAddresses, 
  updateAdminUserRole, 
  unlockAdminUser 
} from "@/lib/api";
import { CustomerDetailTabs, ActionSubmitButton } from "@/components/customer-detail-client";
import { orderStatusTone, viAdminOrderPipelineLabel } from "@/lib/order-status";

export const dynamic = "force-dynamic";

function asDate(raw?: string | number[] | null): string {
  if (!raw) return "—";
  if (typeof raw === "string") {
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? raw : d.toLocaleString("vi-VN");
  }
  if (Array.isArray(raw) && raw.length >= 3) {
    const y = Number(raw[0]);
    const m = Number(raw[1]);
    const d = Number(raw[2]);
    if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return "—";
    const hh = raw.length > 3 ? Number(raw[3]) : 0;
    const mm = raw.length > 4 ? Number(raw[4]) : 0;
    const ss = raw.length > 5 ? Number(raw[5]) : 0;
    return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y} ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
  }
  return "—";
}

function resolveAvatarUrl(raw?: string | null): string | null {
  const v = String(raw ?? "").trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v) || v.startsWith("data:")) return v;
  const apiBase = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").trim();
  let origin = (process.env.API_SERVER_ORIGIN ?? "http://localhost:8900").trim();
  if (!/^https?:\/\//i.test(origin)) {
    origin = `http://${origin.replace(/^\/+/, "")}`;
  }
  origin = origin.replace(/\/+$/, "");
  if (/^https?:\/\//i.test(apiBase)) {
    origin = apiBase.replace(/\/api\/?$/i, "").replace(/\/+$/, "");
  }
  return v.startsWith("/") ? `${origin}${v}` : `${origin}/${v}`;
}

function fieldLabel(field?: string | null): string {
  const f = String(field ?? "").trim().toLowerCase();
  if (f === "firstname") return "Tên";
  if (f === "lastname") return "Họ";
  if (f === "phonenumber") return "Số điện thoại";
  if (f === "email") return "Email";
  if (f === "gender") return "Giới tính";
  if (f === "birthdate") return "Ngày sinh";
  if (f === "avatarurl") return "Ảnh đại diện";
  return field ?? "—";
}

export default async function AdminCustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getAdminSession();
  const p = await params;
  const id = Number(p.id);
  if (!session.token || !Number.isFinite(id) || id <= 0) notFound();

  // Fetch in parallel
  const [user, ordersResponse, devices, addresses] = await Promise.all([
    getAdminUserProfile(id, { accessToken: session.token }),
    listAdminOrders({ userId: id, accessToken: session.token }),
    listAdminUserDevices(id, { accessToken: session.token }),
    listAdminUserAddresses(id, { accessToken: session.token }),
  ]);

  if (!user) notFound();

  const orders = Array.isArray(ordersResponse) ? ordersResponse : [];
  const computedCompletedOrders = orders.filter(o => o.status === 'DELIVERED').length;
  const computedTotalSpent = orders.filter(o => o.status === 'DELIVERED').reduce((sum, o) => sum + Number(o.total ?? 0), 0);
  
  const avatarUrl = resolveAvatarUrl(user.userDetails?.avatarUrl ?? null);
  const changeLogs = Array.isArray(user.userDetails?.changeLogs) ? user.userDetails!.changeLogs! : [];
  const roleName = user.role?.roleName ?? "ROLE_USER";
  const fullName = [user.userDetails?.firstName, user.userDetails?.lastName].filter(Boolean).join(" ").trim() || "—";

  const isLocked = !user.activated;

  // Server actions
  async function unlockAction() {
    "use server";
    const session = await getAdminSession();
    if (!session.token) return;
    await unlockAdminUser(id, { accessToken: session.token });
    revalidatePath(`/admin/customers/${id}`);
  }

  async function updateRoleAction(formData: FormData) {
    "use server";
    const session = await getAdminSession();
    if (!session.token) return;
    const role = formData.get("roleName")?.toString();
    if (role && (role === "ROLE_USER" || role === "ROLE_ADMIN" || role === "ROLE_SUPER_ADMIN")) {
      await updateAdminUserRole(id, { roleName: role, performedBy: session.username ?? "admin" }, { accessToken: session.token });
      revalidatePath(`/admin/customers/${id}`);
    }
  }

  const rank =
    computedTotalSpent >= 50_000_000
      ? { label: "Hội viên Kim Cương", tone: "from-cyan-500 to-blue-600 text-white shadow-cyan-500/25", icon: "diamond" }
      : computedTotalSpent >= 20_000_000
      ? { label: "Hội viên Bạch Kim", tone: "from-indigo-500 to-purple-600 text-white shadow-indigo-500/25", icon: "military_tech" }
      : computedTotalSpent >= 5_000_000
      ? { label: "Hội viên Vàng", tone: "from-amber-400 to-orange-500 text-white shadow-amber-500/25", icon: "stars" }
      : { label: "Hội viên Bạc", tone: "from-slate-500 to-slate-700 text-white shadow-slate-500/20", icon: "workspace_premium" };

  const overviewContent = (
    <div key="overview" className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-2 space-y-6">
        <section className="rounded-[2.2rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 p-6 sm:p-8 shadow-sm dark:shadow-2xl backdrop-blur-2xl">
          <div className="flex flex-wrap items-center gap-5 mb-8">
            <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-2xl ring-4 ring-indigo-500/20 shadow-md">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-500 to-cyan-500 text-white font-black text-2xl">
                  {fullName.charAt(0).toUpperCase() || "U"}
                </div>
              )}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-black text-slate-900 dark:text-white font-headline">{fullName}</h2>
                <span className={`inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r ${rank.tone} px-3 py-0.5 text-xs font-black shadow-sm`}>
                  <span className="material-symbols-outlined text-[13px]">{rank.icon}</span>
                  {rank.label}
                </span>
              </div>
              <p className="text-sm font-medium text-slate-500 dark:text-zinc-400">{user.email ?? "—"}</p>
              <div className="pt-2 flex flex-wrap gap-2">
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold border ${isLocked ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30' : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'}`}>
                  {isLocked ? "Đã khóa" : "Hoạt động"}
                </span>
                <span className="inline-flex items-center rounded-full bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  {roleName.replace("ROLE_", "")}
                </span>
              </div>
            </div>
          </div>

          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-slate-50/80 dark:bg-zinc-900/60 p-4 border border-slate-200/60 dark:border-white/5"><dt className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1">ID Tài Khoản</dt><dd className="text-sm font-black font-mono text-indigo-600 dark:text-cyan-400">#{user.id ?? "—"}</dd></div>
            <div className="rounded-2xl bg-slate-50/80 dark:bg-zinc-900/60 p-4 border border-slate-200/60 dark:border-white/5"><dt className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1">Tên đăng nhập</dt><dd className="text-sm font-bold text-slate-900 dark:text-white">{user.userName ?? "—"}</dd></div>
            <div className="rounded-2xl bg-slate-50/80 dark:bg-zinc-900/60 p-4 border border-slate-200/60 dark:border-white/5"><dt className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1">Số điện thoại</dt><dd className="text-sm font-bold text-slate-900 dark:text-white">{user.phoneNumber ?? "—"}</dd></div>
            <div className="rounded-2xl bg-slate-50/80 dark:bg-zinc-900/60 p-4 border border-slate-200/60 dark:border-white/5"><dt className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1">Ngày sinh</dt><dd className="text-sm font-bold text-slate-900 dark:text-white">{asDate(user.userDetails?.birthDate ?? null)}</dd></div>
            <div className="rounded-2xl bg-slate-50/80 dark:bg-zinc-900/60 p-4 border border-slate-200/60 dark:border-white/5"><dt className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1">Giới tính</dt><dd className="text-sm font-bold text-slate-900 dark:text-white">{user.userDetails?.gender ?? "—"}</dd></div>
            <div className="rounded-2xl bg-slate-50/80 dark:bg-zinc-900/60 p-4 border border-slate-200/60 dark:border-white/5"><dt className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1">Cập nhật gần nhất</dt><dd className="text-sm font-bold text-slate-900 dark:text-white">{asDate(user.updatedAt ?? null)}</dd></div>
          </dl>
        </section>

        <section className="rounded-[2.2rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 p-6 sm:p-8 shadow-sm dark:shadow-2xl backdrop-blur-2xl">
          <h3 className="text-lg font-black font-headline text-slate-900 dark:text-white mb-4">Lịch sử thay đổi hồ sơ</h3>
          {changeLogs.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-zinc-400">Chưa có lịch sử thay đổi.</p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-white/10">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/80 dark:bg-zinc-900/60 text-slate-500 dark:text-zinc-400 text-xs uppercase font-bold tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Thời gian</th>
                    <th className="px-4 py-3">Trường</th>
                    <th className="px-4 py-3">Cũ</th>
                    <th className="px-4 py-3">Mới</th>
                    <th className="px-4 py-3">Người sửa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5 bg-white/50 dark:bg-zinc-950/40">
                  {changeLogs.map((log, idx) => (
                    <tr key={String(log?.id ?? `log-${idx}`)} className="hover:bg-slate-50/50 dark:hover:bg-zinc-900/40 transition-colors">
                      <td className="px-4 py-3 text-slate-600 dark:text-zinc-400 font-mono text-xs">{asDate(log?.changedAt ?? null)}</td>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{fieldLabel(log?.changedField)}</td>
                      <td className="px-4 py-3 text-slate-500 dark:text-zinc-400">{log?.oldValue ?? "—"}</td>
                      <td className="px-4 py-3 text-emerald-600 dark:text-emerald-400 font-bold">{log?.newValue ?? "—"}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-zinc-400">{log?.changedBy ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <div className="space-y-6">
        <section className="rounded-[2.2rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 p-6 shadow-sm dark:shadow-2xl backdrop-blur-2xl">
          <h3 className="text-lg font-black font-headline text-slate-900 dark:text-white mb-4">Hành động Quản trị</h3>
          <div className="space-y-4">
            {isLocked && (
              <form action={unlockAction}>
                <ActionSubmitButton pendingText="Đang mở khóa..." className="h-11 w-full rounded-2xl bg-emerald-600 px-4 text-sm font-black text-white shadow-lg shadow-emerald-600/30 transition-all hover:bg-emerald-500 hover:shadow-emerald-600/40 active:scale-95 disabled:pointer-events-none disabled:opacity-50">
                  Mở khóa tài khoản
                </ActionSubmitButton>
              </form>
            )}
            
            <form action={updateRoleAction} className="space-y-3 p-4 rounded-2xl bg-slate-50/80 dark:bg-zinc-900/60 border border-slate-200/60 dark:border-white/5">
              <label htmlFor="roleName" className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Cập nhật phân quyền</label>
              <select name="roleName" id="roleName" defaultValue={roleName} className="block w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900 text-slate-900 dark:text-white text-sm font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 h-11 px-3 outline-none">
                <option value="ROLE_USER">Khách hàng thông thường (USER)</option>
                <option value="ROLE_ADMIN">Quản trị viên (ADMIN)</option>
                <option value="ROLE_SUPER_ADMIN">Tổng quản trị (SUPER_ADMIN)</option>
              </select>
              <ActionSubmitButton pendingText="Đang cập nhật...">Cập nhật quyền</ActionSubmitButton>
            </form>
          </div>
        </section>
        
        <section className="rounded-[2.2rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 p-6 shadow-sm dark:shadow-2xl backdrop-blur-2xl">
          <h3 className="text-lg font-black font-headline text-slate-900 dark:text-white mb-4">Chỉ số tài khoản</h3>
          
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/30 p-4 text-center border border-indigo-200/50 dark:border-indigo-800/30">
              <p className="text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400 mb-1">Chi Tiêu</p>
              <p className="text-lg font-black text-slate-900 dark:text-white font-headline">
                {computedTotalSpent.toLocaleString('vi-VN')} đ
              </p>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400 mt-1">
                {computedCompletedOrders} đơn hoàn tất
              </p>
            </div>
            <div className="rounded-2xl bg-cyan-50/50 dark:bg-cyan-950/30 p-4 text-center border border-cyan-200/50 dark:border-cyan-800/30">
              <p className="text-[10px] font-black uppercase tracking-widest text-cyan-600 dark:text-cyan-400 mb-1">Đơn Hàng</p>
              <p className="text-lg font-black text-slate-900 dark:text-white font-headline">
                {orders.length}
              </p>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400 mt-1">
                tổng số đơn
              </p>
            </div>
          </div>
          
          <ul className="space-y-3 text-sm">
            <li className="flex justify-between items-center rounded-xl bg-slate-50/80 dark:bg-zinc-900/60 p-3 border border-slate-200/60 dark:border-white/5"><span className="text-slate-500 dark:text-zinc-400 font-medium">Thiết bị đã đăng nhập</span><span className="font-black text-slate-900 dark:text-white">{devices.length}</span></li>
            <li className="flex justify-between items-center rounded-xl bg-slate-50/80 dark:bg-zinc-900/60 p-3 border border-slate-200/60 dark:border-white/5"><span className="text-slate-500 dark:text-zinc-400 font-medium">Địa chỉ giao nhận lưu trữ</span><span className="font-black text-slate-900 dark:text-white">{addresses.length}</span></li>
          </ul>
        </section>
      </div>
    </div>
  );

  const ordersContent = (
    <div key="orders" className="rounded-[2.2rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 shadow-sm dark:shadow-2xl overflow-hidden backdrop-blur-2xl">
      <div className="p-6 border-b border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-zinc-900/60">
        <h3 className="text-lg font-black font-headline text-slate-900 dark:text-white">Lịch sử mua hàng</h3>
        <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">Danh sách các đơn hàng gần đây của khách hàng.</p>
      </div>
      {orders.length === 0 ? (
        <div className="p-12 text-center text-slate-400 dark:text-zinc-500 font-medium">Chưa có đơn hàng nào phát sinh.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50/50 dark:bg-zinc-900/40 text-slate-500 dark:text-zinc-400 text-xs uppercase font-bold tracking-wider border-b border-slate-200/80 dark:border-white/10">
              <tr>
                <th className="px-6 py-4">Mã đơn</th>
                <th className="px-6 py-4">Ngày đặt</th>
                <th className="px-6 py-4">Trạng thái</th>
                <th className="px-6 py-4">Tổng tiền</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {orders.map((o: any) => (
                <tr key={o.id} className="hover:bg-slate-50/80 dark:hover:bg-zinc-900/50 transition-colors">
                  <td className="px-6 py-4 font-mono font-bold text-indigo-600 dark:text-cyan-400">
                    <Link href={`/admin/orders/${o.id}`}>{o.orderNumber || `#${o.id}`}</Link>
                  </td>
                  <td className="px-6 py-4 text-slate-600 dark:text-zinc-400">{asDate(o.createdAt)}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.1em] shadow-sm ${orderStatusTone(o.status)}`}>
                      {viAdminOrderPipelineLabel(o.status)}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-black font-headline text-slate-900 dark:text-white">{(o.total ?? o.totalAmount ?? 0).toLocaleString('vi-VN')} đ</td>
                  <td className="px-6 py-4 text-right">
                    <Link href={`/admin/orders/${o.id}`} className="text-xs font-bold text-indigo-600 dark:text-cyan-400 hover:underline">
                      Chi tiết →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  const addressesContent = (
    <div key="addresses" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {addresses.length === 0 ? (
        <div className="col-span-full rounded-[2rem] border border-dashed border-slate-200 dark:border-white/10 p-12 text-center text-slate-400 dark:text-zinc-500 font-medium">
          Chưa có địa chỉ nào được lưu.
        </div>
      ) : (
        addresses.map((addr) => (
          <div key={addr.id} className={`rounded-[2rem] border p-6 transition-all hover:-translate-y-1 backdrop-blur-2xl ${addr.isDefault ? 'border-cyan-500/50 bg-cyan-50/20 dark:bg-cyan-950/20 shadow-md shadow-cyan-500/5' : 'border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80'}`}>
            <div className="flex items-center gap-2 mb-3">
              <span className={`material-symbols-outlined text-[20px] ${addr.isDefault ? 'text-cyan-600 dark:text-cyan-400' : 'text-slate-400'}`}>
                {addr.isDefault ? 'home' : 'location_on'}
              </span>
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">{addr.isDefault ? 'Địa chỉ mặc định' : 'Địa chỉ phụ'}</h4>
            </div>
            <p className="text-sm text-slate-600 dark:text-zinc-400 leading-relaxed font-medium">
              {addr.fullAddress || [addr.streetLine, addr.wardName, addr.districtName, addr.provinceName].filter(Boolean).join(", ")}
            </p>
          </div>
        ))
      )}
    </div>
  );

  const devicesContent = (
    <div key="devices" className="rounded-[2.2rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 shadow-sm dark:shadow-2xl overflow-hidden backdrop-blur-2xl">
      <div className="p-6 border-b border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-zinc-900/60">
        <h3 className="text-lg font-black font-headline text-slate-900 dark:text-white">Thiết bị đăng nhập</h3>
        <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">Các thiết bị đã từng sử dụng tài khoản này.</p>
      </div>
      {devices.length === 0 ? (
        <div className="p-12 text-center text-slate-400 dark:text-zinc-500 font-medium">Chưa có thiết bị nào.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50/50 dark:bg-zinc-900/40 text-slate-500 dark:text-zinc-400 text-xs uppercase font-bold tracking-wider border-b border-slate-200/80 dark:border-white/10">
              <tr>
                <th className="px-6 py-4">Thiết bị</th>
                <th className="px-6 py-4">IP</th>
                <th className="px-6 py-4">Vị trí</th>
                <th className="px-6 py-4">Lần cuối truy cập</th>
                <th className="px-6 py-4">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {devices.map((device) => (
                <tr key={device.id} className="hover:bg-slate-50/80 dark:hover:bg-zinc-900/50 transition-colors">
                  <td className="px-6 py-4 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span className="material-symbols-outlined text-slate-400">devices</span>
                    {device.deviceLabel || "Không rõ"}
                  </td>
                  <td className="px-6 py-4 text-slate-600 dark:text-zinc-400 font-mono text-xs">{device.lastLoginIp || "—"}</td>
                  <td className="px-6 py-4 text-slate-600 dark:text-zinc-400 font-medium">{device.lastLoginLocation || "—"}</td>
                  <td className="px-6 py-4 text-slate-600 dark:text-zinc-400">{asDate(device.lastSeenAt)}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold border
                      ${(device as any).isActive ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30' : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-zinc-700'}`}>
                      {(device as any).isActive ? 'Đang hoạt động' : 'Đã đăng xuất'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-8 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Flagship Header */}
      <section className="relative overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/80 p-6 sm:p-10 shadow-sm dark:shadow-2xl backdrop-blur-2xl transition-colors">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-indigo-500/10 dark:bg-indigo-600/20 blur-[100px]" />
          <div className="absolute -right-20 -bottom-20 h-72 w-72 rounded-full bg-cyan-500/10 dark:bg-cyan-600/20 blur-[100px]" />
        </div>
        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/80 dark:bg-indigo-500/10 px-3.5 py-1 text-xs font-black uppercase tracking-[0.18em] text-indigo-700 dark:text-indigo-300 shadow-sm">
              <span className="material-symbols-outlined text-[15px]">badge</span>
              Hồ sơ người dùng #{id}
            </div>
            <h1 className="mt-4 font-headline text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 dark:text-white">
              Chi tiết khách hàng
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm sm:text-base font-medium text-slate-500 dark:text-zinc-400 leading-relaxed">
              Quản lý thông tin cá nhân, lịch sử đơn hàng, thiết bị đăng nhập và cấp độ phân quyền.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link 
              href="/admin/customers" 
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-zinc-900/80 px-5 py-3 text-sm font-bold text-slate-700 dark:text-white shadow-sm hover:bg-slate-50 dark:hover:bg-zinc-800 transition-all hover:scale-105"
            >
              <span className="material-symbols-outlined text-lg">arrow_back</span>
              Quay lại danh sách
            </Link>
          </div>
        </div>
      </section>

      <CustomerDetailTabs 
        overviewContent={overviewContent}
        ordersContent={ordersContent}
        addressesContent={addressesContent}
        devicesContent={devicesContent}
      />
    </div>
  );
}
