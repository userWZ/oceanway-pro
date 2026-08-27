import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import type { RetailFailure, RetailResult } from "@/integrations/retail/contracts";

const REQUEST_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const LOCAL_FIXTURE_BRIDGE_MODE = "local-cookie-fixture";
const COOKIE_NAME_PATTERN = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;
const COOKIE_VALUE_PATTERN = /^[\x21\x23-\x2B\x2D-\x3A\x3C-\x5B\x5D-\x7E]{1,4096}$/;
const DEFAULT_RETAIL_SESSION_COOKIE_NAME = "oceanway_session";
const SESSION_COOKIE_ENV_NAMES = ["OCEANWAY_RETAIL_SESSION_COOKIE_NAME", "OCEANWAY_RETAIL_PORTAL_SESSION_COOKIE_NAME"] as const;
const MAX_RETAIL_QUERY_LENGTH = 2_048;

/**
 * Resolve the browser-facing Retail session without exposing it to React.
 *
 * A raw Cookie passthrough is deliberately available only for a loopback
 * synthetic fixture. VOZEB's local session and the Retail Portal session are
 * different identities; production must provide an explicit server-side
 * Identity Map/Session Bridge before this function can return a value.
 */
export async function getRetailPortalCookieHeader() {
    if (!isLocalFixtureBridgeEnabled()) return undefined;
    const cookieStore = await cookies();
    const configuredNames = SESSION_COOKIE_ENV_NAMES.map((name) => process.env[name]?.trim()).filter((value): value is string => Boolean(value));
    if (configuredNames.some((value) => !COOKIE_NAME_PATTERN.test(value) || value === "vozeb_pro_session")) return undefined;
    if (new Set(configuredNames).size > 1) return undefined;
    const name = configuredNames[0] || DEFAULT_RETAIL_SESSION_COOKIE_NAME;
    const value = cookieStore.get(name)?.value;
    return value && COOKIE_VALUE_PATTERN.test(value) ? `${name}=${value}` : undefined;
}

/**
 * Reject query keys that are not part of the public Portal contract. This
 * keeps the BFF from becoming a generic proxy and makes duplicate parameters
 * fail closed instead of silently choosing one value.
 */
export function readRetailQuery(request: Request, allowedKeys: readonly string[]): URLSearchParams | Response {
    const rawQuery = request.url.includes("?") ? request.url.slice(request.url.indexOf("?") + 1).split("#", 1)[0] : "";
    if (rawQuery.length > MAX_RETAIL_QUERY_LENGTH) return retailEarlyFailureResponse(request, "invalid_query", "查询参数无效。", 422);
    if (/%(?![0-9A-Fa-f]{2})/.test(rawQuery)) return retailEarlyFailureResponse(request, "invalid_query", "查询参数无效。", 422);
    let params: URLSearchParams;
    try {
        params = new URL(request.url).searchParams;
    } catch {
        return retailEarlyFailureResponse(request, "invalid_query", "查询参数无效。", 422);
    }
    const allowed = new Set(allowedKeys);
    for (const key of new Set(params.keys())) {
        const values = params.getAll(key);
        if (!allowed.has(key) || values.length !== 1) return retailEarlyFailureResponse(request, "invalid_query", "查询参数无效。", 422);
    }
    return params;
}

export function retailIdentityBridgeRequiredResponse(request: Request) {
    return retailEarlyFailureResponse(request, "retail_identity_bridge_required", "当前账号尚未完成 Retail 账户绑定。", 503);
}

/** Keep unexpected BFF/adapter exceptions from becoming framework HTML errors. */
export async function runRetailRoute(request: Request, handler: () => Response | Promise<Response>) {
    try {
        return await handler();
    } catch {
        return retailEarlyFailureResponse(request, "retail_route_unavailable", "Retail 服务暂时不可用，请稍后重试。", 503);
    }
}

/**
 * Resolve one bounded request ID for every BFF response, including failures
 * that happen before the adapter is assembled. User supplied IDs are kept
 * only when they satisfy the same safe grammar used by the transport.
 */
export function retailRequestId(request?: Request) {
    const candidate = request?.headers.get("x-request-id")?.trim();
    return candidate && REQUEST_ID_PATTERN.test(candidate) ? candidate : `ow_${crypto.randomUUID()}`;
}

export function retailEarlyFailureResponse(request: Request, code: string, message: string, status: number) {
    const requestId = retailRequestId(request);
    const headers = new Headers({ "cache-control": "no-store", "content-type": "application/json", "x-request-id": requestId });
    return NextResponse.json({ error: { code, message }, request_id: requestId }, { status, headers });
}

export function retailResultResponse<T>(result: RetailResult<T>, options: { status?: number; sensitive?: boolean; empty?: boolean } = {}) {
    if (!result.ok) return retailFailureResponse(result.failure);
    const headers = new Headers({ "cache-control": "private, no-store", "content-type": "application/json" });
    if (result.requestId) headers.set("x-request-id", result.requestId);
    if (options.empty) return new NextResponse(null, { status: options.status ?? 204, headers });
    return NextResponse.json({ data: result.data }, { status: options.status ?? 200, headers });
}

export function retailFailureResponse(failure: RetailFailure) {
    const status = failure.status && failure.status >= 400 && failure.status <= 599 ? failure.status : failureStatus(failure.kind);
    const headers = new Headers({ "cache-control": "no-store", "content-type": "application/json" });
    if (failure.requestId) headers.set("x-request-id", failure.requestId);
    return NextResponse.json({ error: { code: failure.code, message: failure.message }, ...(failure.requestId ? { request_id: failure.requestId } : {}) }, { status, headers });
}

function failureStatus(kind: RetailFailure["kind"]) {
    switch (kind) {
        case "session_required":
        case "unauthorized":
            return 401;
        case "forbidden":
            return 403;
        case "not_found":
            return 404;
        case "invalid_request":
            return 400;
        case "response_too_large":
            return 413;
        default:
            return 503;
    }
}

function isLocalFixtureBridgeEnabled() {
    // The raw-cookie passthrough exists only for local synthetic fixtures. A
    // production process must never be able to enable it through an env typo.
    if (process.env.NODE_ENV === "production") return false;
    if (process.env.OCEANWAY_RETAIL_SESSION_BRIDGE_MODE?.trim() !== LOCAL_FIXTURE_BRIDGE_MODE) return false;
    const origin = process.env.OCEANWAY_RETAIL_API_ORIGIN?.trim();
    if (!origin) return false;
    try {
        const url = new URL(origin);
        return url.protocol === "http:" && ["127.0.0.1", "localhost", "::1", "[::1]"].includes(url.hostname) && !url.username && !url.password && url.pathname === "/" && !url.search && !url.hash;
    } catch {
        return false;
    }
}
