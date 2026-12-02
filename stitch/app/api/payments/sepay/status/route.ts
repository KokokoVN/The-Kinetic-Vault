import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getUserIdFromAccessToken } from "@/lib/auth";
import { getResolvedApiRoot } from "@/app/api/cart/_shared";
import { buildInternalServiceHeaders } from "@/lib/internal-service-headers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const jar = await cookies();
  const accessToken = jar.get("accessToken")?.value?.trim() ?? "";
  if (!accessToken || !getUserIdFromAccessToken(accessToken)) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  const url = new URL(req.url);
  const paymentIdRaw = Number(url.searchParams.get("paymentId") ?? 0);
  const paymentId = Number.isFinite(paymentIdRaw) && paymentIdRaw > 0 ? Math.floor(paymentIdRaw) : null;
  if (!paymentId) {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 });
  }

  const paymentBase = (process.env.PAYMENT_SERVICE_URL ?? "http://localhost:8814").trim().replace(/\/+$/, "");
  const apiRoot = getResolvedApiRoot();
  const headers = buildInternalServiceHeaders();

  try {
    const direct = await fetch(`${paymentBase}/${paymentId}`, { method: "GET", cache: "no-store", headers });
    if (direct.ok) {
      const json = await direct.json().catch(() => null);
      return NextResponse.json(json ?? {}, { status: 200 });
    }
    const gw = await fetch(`${apiRoot}/payments/${paymentId}`, { method: "GET", cache: "no-store", headers });
    const text = await gw.text().catch(() => "{}");
    return new NextResponse(text || "{}", { status: gw.status, headers: { "Content-Type": "application/json; charset=utf-8" } });
  } catch {
    return NextResponse.json({ error: "UPSTREAM_ERROR" }, { status: 502 });
  }
}

