import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getUserIdFromAccessToken } from "@/lib/auth";
import { getResolvedApiRoot } from "@/app/api/cart/_shared";
import { buildInternalServiceHeaders } from "@/lib/internal-service-headers";

function getNotificationServiceBase(): string {
  return (process.env.NOTIFICATION_SERVICE_URL ?? "http://localhost:8815").trim().replace(/\/+$/, "");
}

export async function PATCH(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const jar = await cookies();
  const accessToken = jar.get("accessToken")?.value?.trim() ?? "";
  if (!accessToken) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const userId = getUserIdFromAccessToken(accessToken);
  if (!userId) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isFinite(numId) || numId <= 0) {
    return NextResponse.json({ error: "INVALID_ID" }, { status: 400 });
  }

  const base = getNotificationServiceBase();
  const apiRoot = getResolvedApiRoot();

  try {
    const [userRes, notifRes] = await Promise.all([
      fetch(`${apiRoot}/accounts/users/${encodeURIComponent(String(userId))}`, {
        method: "GET",
        cache: "no-store",
        headers: { Authorization: `Bearer ${accessToken}` },
      }),
      fetch(`${base}/${encodeURIComponent(String(Math.floor(numId)))}`, {
        method: "GET",
        cache: "no-store",
        headers: buildInternalServiceHeaders(),
      }),
    ]);

    if (!userRes.ok) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: userRes.status });
    }
    if (!notifRes.ok) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: notifRes.status });
    }

    const user = (await userRes.json().catch(() => null)) as { email?: string | null } | null;
    const notif = (await notifRes.json().catch(() => null)) as { recipient?: string | null } | null;
    const userEmail = String(user?.email ?? "").trim().toLowerCase();
    const recipient = String(notif?.recipient ?? "").trim().toLowerCase();
    if (!userEmail || !recipient || userEmail !== recipient) {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    const res = await fetch(`${base}/${encodeURIComponent(String(Math.floor(numId)))}/read`, {
      method: "PATCH",
      cache: "no-store",
      headers: buildInternalServiceHeaders({ "Content-Type": "application/json" }),
    });
    const text = await res.text().catch(() => "");
    return new NextResponse(text || "{}", {
      status: res.status,
      headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json; charset=utf-8" },
    });
  } catch {
    return NextResponse.json({ error: "NETWORK_ERROR" }, { status: 502 });
  }
}
