function isLoopback(hostname: string) {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]" || hostname === "::1";
}

function isDevelopmentLoopbackAlias(origin: URL, expected: URL) {
  return origin.protocol === expected.protocol
    && origin.port === expected.port
    && isLoopback(origin.hostname)
    && isLoopback(expected.hostname);
}

export function isAllowedSameOrigin(
  originHeader: string | null,
  requestOrigin: string,
  configuredOrigin: string | undefined,
  nodeEnvironment: string | undefined,
) {
  if (!originHeader) return false;
  try {
    const origin = new URL(originHeader);
    if (configuredOrigin && origin.origin === new URL(configuredOrigin).origin) return true;
    if (nodeEnvironment === "production") return false;

    const request = new URL(requestOrigin);
    if (origin.origin === request.origin || isDevelopmentLoopbackAlias(origin, request)) return true;
    return configuredOrigin !== undefined && isDevelopmentLoopbackAlias(origin, new URL(configuredOrigin));
  } catch {
    return false;
  }
}
