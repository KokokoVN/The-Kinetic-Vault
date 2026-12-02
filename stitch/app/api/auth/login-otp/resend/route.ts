import { NextResponse } from "next/server";
import { resendLoginOtpDetailed } from "@/lib/api";

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { identity?: string; deviceFingerprint?: string };
    const identity = String(body.identity ?? "").trim();
    const deviceFingerprint = String(body.deviceFingerprint ?? "").trim();
    if (!identity || !deviceFingerprint) {
      return NextResponse.json(
        { ok: false, error: "MISSING_PARAMS", message: "Thiếu thông tin để gửi lại OTP đăng nhập." },
        { status: 400 },
      );
    }

    const result = await resendLoginOtpDetailed({ identity, deviceFingerprint });
    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error ?? "RESEND_FAILED", message: result.message },
        { status: result.status || 400 },
      );
    }

    return NextResponse.json({ ok: true, message: result.message });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Không thể gửi lại mã OTP.";
    return NextResponse.json({ ok: false, error: "RESEND_FAILED", message }, { status: 500 });
  }
}
