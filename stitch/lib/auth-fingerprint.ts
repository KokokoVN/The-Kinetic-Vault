/**
 * Tạo device fingerprint ổn định phía client (hỗ trợ cả chuỗi Unicode).
 */
export function buildClientDeviceFingerprint(identity: string): string {
  const value = identity.trim();
  if (!value || typeof window === "undefined") {
    return "";
  }
  try {
    const bytes = new TextEncoder().encode(value);
    let binary = "";
    for (const byte of bytes) {
      binary += String.fromCharCode(byte);
    }
    return window.btoa(binary).replace(/=+$/g, "").slice(0, 32);
  } catch {
    return value.replace(/[^a-zA-Z0-9._@-]/g, "_").slice(0, 32) || "web-client";
  }
}
