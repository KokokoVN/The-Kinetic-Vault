import { getAdminSession } from "@/lib/auth-server";
import { getAdminUserBrief, listAdminUsers } from "@/lib/api";
import { listNotificationsByEmail, sendNotification } from "@/lib/notification-api";
import { NotificationInbox } from "@/components/notification-inbox";
import { NotificationComposeForm } from "@/components/notification-compose-form";
import { getUserIdFromAccessToken } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AdminNotificationsPage({ searchParams }: { searchParams?: Promise<{ success?: string; error?: string }> }) {
  const sp = searchParams ? await searchParams : undefined;
  const session = await getAdminSession();
  const uid = getUserIdFromAccessToken(session.token);
  const user = uid ? await getAdminUserBrief(uid, { accessToken: session.token }) : null;
  const meEmail = user?.email?.trim() || (session.username ? `${session.username}@gmail.com` : "");
  const inboxEmail = meEmail;
  const items = inboxEmail ? await listNotificationsByEmail(inboxEmail) : [];
  const users = (await listAdminUsers({ accessToken: session.token }))
    .filter((u) => Boolean(u.email?.trim()))
    .map((u) => ({ id: Number(u.id ?? 0), userName: u.userName ?? null, email: u.email ?? null }))
    .filter((u) => Number.isFinite(u.id) && u.id > 0);

  async function sendAction(formData: FormData) {
    "use server";
    const recipientRaw = String(formData.get("recipient") ?? "").trim();
    const subject = String(formData.get("subject") ?? "").trim();
    const body = String(formData.get("body") ?? "").trim();
    const channel = String(formData.get("channel") ?? "EMAIL").trim();
    const html = formData.get("html") != null;
    const recipient = recipientRaw;
    if (!recipient || !subject || !body) {
      redirect("/admin/notifications?error=validation");
    }
    const recipients = recipient
      .split(/[;,\n]/)
      .map((v) => v.trim())
      .filter(Boolean)
      .filter((v, idx, arr) => arr.indexOf(v) === idx);
    if (recipients.length === 0) {
      redirect("/admin/notifications?error=validation");
    }
    const results = await Promise.allSettled(
      recipients.map((to) => sendNotification({ channel, recipient: to, subject, body, html })),
    );
    const okCount = results.filter((r) => r.status === "fulfilled" && r.value != null).length;
    if (okCount === 0) {
      redirect("/admin/notifications?error=send");
    }
    redirect(`/admin/notifications?success=send&sent=${encodeURIComponent(String(okCount))}`);
  }

  const unreadCount = items.filter((i) => String(i.status ?? "").toUpperCase() !== "READ").length;

  return (
    <div className="space-y-8 pb-16 text-slate-800 dark:text-zinc-100 animate-in fade-in slide-in-from-bottom-3 duration-300">
      {/* ==================== HERO HEADER CARD ==================== */}
      <section className="relative overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-[#0b0f19]/85 p-6 sm:p-10 shadow-sm dark:shadow-2xl backdrop-blur-2xl transition-colors">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-indigo-500/15 dark:bg-cyan-500/20 blur-[100px]" />
          <div className="absolute -right-20 -bottom-20 h-72 w-72 rounded-full bg-blue-500/15 dark:bg-indigo-600/20 blur-[100px]" />
        </div>
        
        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 dark:border-cyan-500/30 bg-indigo-50/80 dark:bg-cyan-950/40 px-3.5 py-1 text-[11px] font-black uppercase tracking-[0.2em] text-indigo-700 dark:text-cyan-300 backdrop-blur-md shadow-xs">
                <span className="material-symbols-outlined text-[15px] material-filled">notifications_active</span>
                Notification Dispatch Hub
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/80 dark:bg-emerald-950/40 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                </span>
                Kênh thông báo trực tiếp
              </span>
            </div>

            <h1 className="mt-3.5 font-headline text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white drop-shadow-xs">
              Hộp Thư &amp; Thông Báo
            </h1>
            <p className="mt-2 max-w-2xl text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium leading-relaxed">
              Quản trị đa kênh thông báo hệ thống. Gửi email trực tiếp tới danh sách khách hàng, lưu trữ lịch sử tin nhắn và nhận phản hồi tương tác.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-4 py-3 shadow-xs backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 shadow-xs">
                <span className="material-symbols-outlined text-[22px]">mark_email_unread</span>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">Chưa đọc</p>
                <p className="font-headline text-2xl font-black text-amber-600 dark:text-amber-400">{unreadCount}</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-4 py-3 shadow-xs backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-cyan-400 shadow-xs">
                <span className="material-symbols-outlined text-[22px]">mail</span>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">Tổng thư</p>
                <p className="font-headline text-2xl font-black text-slate-900 dark:text-white">{items.length}</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-4 py-3 shadow-xs backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 shadow-xs">
                <span className="material-symbols-outlined text-[22px]">admin_panel_settings</span>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">Hòm thư Admin</p>
                <p className="max-w-[130px] truncate font-headline text-xs font-black text-slate-900 dark:text-white" title={meEmail || "—"}>
                  {meEmail || "—"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== ACTION NOTICES ==================== */}
      <div className="px-1">
        {sp?.success === "send" ? (
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/80 dark:bg-emerald-950/40 px-5 py-3.5 text-xs sm:text-sm font-semibold text-emerald-900 dark:text-emerald-200 shadow-xs backdrop-blur-md">
            <span className="material-symbols-outlined text-emerald-600 dark:text-emerald-400">check_circle</span>
            <p>Đã gửi thông báo thành công tới danh sách người dùng được chỉ định.</p>
          </div>
        ) : null}
        {sp?.error === "validation" ? (
          <div className="flex items-center gap-3 rounded-2xl border border-rose-200/80 dark:border-rose-500/30 bg-rose-50/80 dark:bg-rose-950/40 px-5 py-3.5 text-xs sm:text-sm font-semibold text-rose-900 dark:text-rose-200 shadow-xs backdrop-blur-md">
            <span className="material-symbols-outlined text-rose-600 dark:text-rose-400">error</span>
            <p>Vui lòng nhập đầy đủ địa chỉ người nhận, tiêu đề thư và nội dung thông điệp.</p>
          </div>
        ) : null}
        {sp?.error === "send" ? (
          <div className="flex items-center gap-3 rounded-2xl border border-rose-200/80 dark:border-rose-500/30 bg-rose-50/80 dark:bg-rose-950/40 px-5 py-3.5 text-xs sm:text-sm font-semibold text-rose-900 dark:text-rose-200 shadow-xs backdrop-blur-md">
            <span className="material-symbols-outlined text-rose-600 dark:text-rose-400">error</span>
            <p>Gửi thông báo thất bại. Vui lòng kiểm tra lại dịch vụ microservice Notification Service.</p>
          </div>
        ) : null}
      </div>

      {/* ==================== WORKSPACE 2-COLUMN ==================== */}
      <div className="grid gap-8 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 dark:bg-cyan-400/10 text-indigo-600 dark:text-cyan-400 border border-indigo-500/20 dark:border-cyan-400/20">
                <span className="material-symbols-outlined text-[20px]">edit_square</span>
              </div>
              <div>
                <h2 className="font-headline text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                  Soạn thảo thông báo
                </h2>
                <p className="text-xs text-slate-400 dark:text-zinc-500">Gửi email / push notification tới người dùng</p>
              </div>
            </div>

            <span className="rounded-full border border-indigo-200/80 dark:border-cyan-500/30 bg-indigo-50/80 dark:bg-cyan-950/40 px-3.5 py-1 text-[11px] font-bold text-indigo-700 dark:text-cyan-300 shadow-xs">
              {users.length} tài khoản trong hệ thống
            </span>
          </div>

          <NotificationComposeForm action={sendAction} defaultRecipient={meEmail} users={users} />
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 dark:bg-cyan-400/10 text-indigo-600 dark:text-cyan-400 border border-indigo-500/20 dark:border-cyan-400/20">
                <span className="material-symbols-outlined text-[20px]">inbox</span>
              </div>
              <div>
                <h2 className="font-headline text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                  Hộp thư hệ thống
                </h2>
                <p className="text-xs text-slate-400 dark:text-zinc-500">Lịch sử thông báo &amp; cập nhật trạng thái</p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-3 py-1 text-[11px] font-bold text-slate-500 dark:text-zinc-400 shadow-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Feed
            </span>
          </div>

          <div className="overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#0b0f19]/90 shadow-sm dark:shadow-2xl backdrop-blur-2xl transition-colors">
            <div className="max-h-[850px] overflow-y-auto p-4 sm:p-6 custom-scrollbar">
              <NotificationInbox items={items} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
