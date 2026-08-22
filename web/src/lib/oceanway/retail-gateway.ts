export const OCEANWAY_RETAIL_GATEWAY = {
    publicHost: "api.ocean-way.top",
    originEnvironmentVariable: "OCEANWAY_RETAIL_API_ORIGIN",
    tokenEnvironmentVariable: "OCEANWAY_RETAIL_INTERNAL_TOKEN",
    browserReceivesInternalToken: false,
    directProviderCallsAllowed: false,
} as const;

export function resolveRetailGatewayUrl(path: string, configuredOrigin = process.env.OCEANWAY_RETAIL_API_ORIGIN) {
    if (!configuredOrigin?.trim()) throw new Error(`${OCEANWAY_RETAIL_GATEWAY.originEnvironmentVariable} is not configured`);
    if (!path.startsWith("/") || path.startsWith("//")) throw new Error("Retail gateway path must be an absolute application path");

    const origin = new URL(configuredOrigin.trim());
    if (origin.username || origin.password) throw new Error("Retail gateway origin must not contain credentials");
    const loopback = origin.hostname === "127.0.0.1" || origin.hostname === "localhost" || origin.hostname === "::1";
    if (origin.protocol !== "https:" && !(origin.protocol === "http:" && loopback)) throw new Error("Retail gateway requires HTTPS except for local loopback development");
    if (origin.pathname !== "/" || origin.search || origin.hash) throw new Error("Retail gateway origin must not contain a path, query, or fragment");

    return new URL(path, origin).toString();
}
