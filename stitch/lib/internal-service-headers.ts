const DEFAULT_DEV_INTERNAL_SECRET =
  "TQjHHfANqChwqKF4nQ0im06mCAhbscepCwvzYUMz/b5CmXiUULFl2NZxOx8HZcfK";

export function getInternalServiceSecret(): string {
  const envSecret = (process.env.INTERNAL_SERVICE_SECRET ?? "").trim();
  return envSecret || DEFAULT_DEV_INTERNAL_SECRET;
}

export function buildInternalServiceHeaders(
  extra?: Record<string, string>,
): Record<string, string> {
  return {
    "User-Agent": "KineticVault-BFF/1.0",
    "X-Internal-Secret": getInternalServiceSecret(),
    ...(extra ?? {}),
  };
}
