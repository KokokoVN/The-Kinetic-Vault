import { NextRequest, NextResponse } from "next/server";
import { apiUrl, adminCatalogHeaders, parseJsonSafe } from "@/lib/api";
import { getUserIdFromAccessToken } from "@/lib/auth";
import { getAdminSession } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await getAdminSession();
    const headerToken = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "").trim() || "";
    const accessToken = headerToken || session.token || "";
    if (!accessToken) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    const derivedUserId = getUserIdFromAccessToken(accessToken);
    const searchParams = req.nextUrl.searchParams;
    const backendUrl = apiUrl(`/catalog/admin/products/paged?${searchParams.toString()}`);

    const res = await fetch(backendUrl, {
      method: "GET",
      cache: "no-store",
      headers: adminCatalogHeaders({
        accessToken,
        username: req.headers.get("X-Username") || session.username || "",
        userId: req.headers.get("X-User-Id") || (derivedUserId ? String(derivedUserId) : ""),
      }),
    });

    if (!res.ok) {
      return NextResponse.json({ error: "Failed to fetch from backend" }, { status: res.status });
    }

    const data = await parseJsonSafe(res);
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
