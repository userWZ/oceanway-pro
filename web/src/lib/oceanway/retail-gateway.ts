export const OCEANWAY_RETAIL_GATEWAY = {
    publicHost: "api.ocean-way.top",
    originEnvironmentVariable: "OCEANWAY_RETAIL_API_ORIGIN",
    tokenEnvironmentVariable: "OCEANWAY_RETAIL_INTERNAL_TOKEN",
    browserReceivesInternalToken: false,
    directProviderCallsAllowed: false,
} as const;

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);

/**
 * Retail is a single upstream boundary.  Only the production gateway and an
 * explicit loopback fixture origin are valid; accepting an arbitrary HTTPS
 * host here would allow a Portal session cookie to be sent to an unintended
 * service.
 */
export function isAllowedRetailGatewayOrigin(configuredOrigin: string) {
    try {
        const origin = new URL(configuredOrigin.trim());
        if (origin.username || origin.password || origin.pathname !== "/" || origin.search || origin.hash) return false;
        const officialOrigin = origin.protocol === "https:" && origin.hostname === OCEANWAY_RETAIL_GATEWAY.publicHost && (!origin.port || origin.port === "443");
        if (officialOrigin) return true;
        // A production process must never be able to redirect a request carrying
        // a Retail session cookie to a local service, even if a transport caller
        // accidentally supplies a fixture origin outside the BFF guard.
        if (process.env.NODE_ENV === "production") return false;
        return origin.protocol === "http:" && LOOPBACK_HOSTS.has(origin.hostname);
    } catch {
        return false;
    }
}

export function resolveRetailGatewayUrl(path: string, configuredOrigin = process.env.OCEANWAY_RETAIL_API_ORIGIN) {
    if (!configuredOrigin?.trim()) throw new Error(`${OCEANWAY_RETAIL_GATEWAY.originEnvironmentVariable} is not configured`);
    if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\") || path.includes("#") || /[\u0000-\u001f\u007f-\u009f]/.test(path)) throw new Error("Retail gateway path must be an absolute application path");

    const origin = new URL(configuredOrigin.trim());
    if (origin.username || origin.password) throw new Error("Retail gateway origin must not contain credentials");
    if (!isAllowedRetailGatewayOrigin(origin.toString())) throw new Error("Retail gateway origin is not an approved Retail boundary");

    return new URL(path, origin).toString();
}
