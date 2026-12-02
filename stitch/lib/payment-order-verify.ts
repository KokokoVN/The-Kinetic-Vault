import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getUserIdFromAccessToken } from "@/lib/auth";
import { getResolvedApiRoot } from "@/app/api/cart/_shared";

export function safeRelativeRedirectPath(raw: unknown, fallback = "/checkout/success"): string {
  const s = String(raw ?? "").trim();
  if (!s) return fallback;
  if (!s.startsWith("/") || s.startsWith("//") || s.startsWith("/\\")) {
    return fallback;
  }
  return s;
}

export type VerifiedOrderPaymentContext =
  | {
      ok: true;
      accessToken: string;
      userId: number;
      amountVnd: number;
      orderNumber: string | null;
    }
  | {
      ok: false;
      response: NextResponse;
    };

export async function verifyOrderForPayment(orderId: number): Promise<VerifiedOrderPaymentContext> {
  const jar = await cookies();
  const accessToken = jar.get("accessToken")?.value?.trim() ?? "";
  const userIdRaw = accessToken ? getUserIdFromAccessToken(accessToken) : null;
  const userIdNum = userIdRaw != null ? Math.floor(Number(userIdRaw)) : 0;
  const userId = Number.isFinite(userIdNum) && userIdNum > 0 ? userIdNum : null;
  if (!accessToken || !userId) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "UNAUTHORIZED", message: "Bạn cần đăng nhập để thực hiện thanh toán." },
        { status: 401 },
      ),
    };
  }

  const apiRoot = getResolvedApiRoot();
  try {
    const orderRes = await fetch(`${apiRoot}/shop/orders/${encodeURIComponent(String(orderId))}`, {
      method: "GET",
      cache: "no-store",
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!orderRes.ok) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: orderRes.status === 403 ? "FORBIDDEN" : "ORDER_NOT_FOUND", message: "Không tìm thấy hoặc không có quyền thanh toán đơn hàng này." },
          { status: orderRes.status === 403 || orderRes.status === 404 || orderRes.status === 401 ? orderRes.status : 502 },
        ),
      };
    }

    const order = (await orderRes.json().catch(() => null)) as {
      total?: number | string | null;
      paymentStatus?: string | null;
      orderNumber?: string | null;
    } | null;

    if (String(order?.paymentStatus ?? "").trim().toUpperCase() === "PAID") {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "ALREADY_PAID", message: "Đơn hàng này đã được thanh toán." },
          { status: 409 },
        ),
      };
    }

    const amountVnd = Math.round(Number(order?.total ?? 0));
    if (!Number.isFinite(amountVnd) || amountVnd <= 0) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "BAD_REQUEST", message: "Số tiền đơn hàng không hợp lệ." },
          { status: 400 },
        ),
      };
    }

    return {
      ok: true,
      accessToken,
      userId,
      amountVnd,
      orderNumber: typeof order?.orderNumber === "string" && order.orderNumber.trim() ? order.orderNumber.trim() : null,
    };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "UPSTREAM_ERROR", message: "Không thể xác minh thông tin đơn hàng." },
        { status: 502 },
      ),
    };
  }
}
