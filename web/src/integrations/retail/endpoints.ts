import type { RetailCapability, RetailUsageListQuery } from "./contracts";

export const RETAIL_PORTAL_PATHS = {
    keys: "/portal/v1/keys",
    models: "/portal/v1/models",
    usage: "/portal/v1/usage",
} as const;

export function retailKeySecretPath(keyId: string) {
    return `${RETAIL_PORTAL_PATHS.keys}/${encodePathSegment(keyId)}/secret`;
}

export function retailKeyPath(keyId: string) {
    return `${RETAIL_PORTAL_PATHS.keys}/${encodePathSegment(keyId)}`;
}

export function retailUsageDetailPath(requestId: string) {
    return `${RETAIL_PORTAL_PATHS.usage}/${encodePathSegment(requestId)}`;
}

export function retailModelsPath(query: { capability?: RetailCapability; limit?: number; offset?: number } = {}) {
    return appendQuery(RETAIL_PORTAL_PATHS.models, [
        ["capability", query.capability],
        ["limit", query.limit],
        ["offset", query.offset],
    ]);
}

export function retailUsagePath(query: RetailUsageListQuery = {}) {
    return appendQuery(RETAIL_PORTAL_PATHS.usage, [
        ["from", query.from],
        ["to", query.to],
        ["model", query.model],
        ["key_id", query.key_id],
        ["q", query.q],
        ["source", query.source],
        ["status", query.status],
        ["sort", query.sort],
        ["limit", query.limit],
        ["offset", query.offset],
    ]);
}

/**
 * Keep path construction in one place so a caller can never turn a public
 * endpoint into an absolute URL or accidentally forward unknown query keys.
 */
function appendQuery(path: string, entries: Array<[string, string | number | undefined]>) {
    const query = new URLSearchParams();
    for (const [key, value] of entries) {
        if (value === undefined || value === "") continue;
        query.set(key, String(value));
    }
    const encoded = query.toString();
    return encoded ? `${path}?${encoded}` : path;
}

function encodePathSegment(value: string) {
    const normalized = value.trim();
    if (!normalized || /[\u0000-\u001f\u007f]/.test(normalized)) throw new Error("Retail path identifier is invalid");
    return encodeURIComponent(normalized);
}
