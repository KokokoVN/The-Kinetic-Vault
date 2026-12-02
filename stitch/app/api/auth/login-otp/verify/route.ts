import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifyLoginOtpDetailed } from "@/lib/api";

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { identity?: string; otp?: string; deviceFingerprint?: string };
    const identity = String(body.identity ?? "").trim();
    const otp = String(body.otp ?? "").trim();
    const deviceFingerprint = String(body.deviceFingerprint ?? "").trim();
    if (!identity || !otp || !deviceFingerprint) {
      return NextResponse.json({ ok: false, error: "MISSING_PARAMS", message: "Thiếu thông tin xác thực OTP." }, { status: 400 });
    }

    const result = await verifyLoginOtpDetailed({ identity, otp, deviceFingerprint });
    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error ?? "INVALID_OTP", message: result.message },
        { status: result.status || 400 },
      );
    }

    const res = result.data;
    const jar = await cookies();
    jar.set("accessToken", res.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    jar.set("refreshToken", res.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });

    return NextResponse.json({ ok: true, userId: res.userId, username: res.username, role: res.role });
  } catch (e) {
    const message = e instanceof Error ? e.message : "OTP_VERIFY_FAILED";
    return NextResponse.json({ ok: false, error: "OTP_VERIFY_FAILED", message }, { status: 500 });
  }
}
