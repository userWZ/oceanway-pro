import { resolveRetailGatewayUrl } from "@/lib/oceanway/retail-gateway";
import { fetchSafeOutbound, UnsafeOutboundUrlError } from "@/lib/server/safe-outbound-fetch";
import type { RetailFailure, RetailParser, RetailResult } from "@/integrations/retail/contracts";

const DEFAULT_SESSION_COOKIE_NAME = "oceanway_session";
const SESSION_COOKIE_ENV_NAMES = ["OCEANWAY_RETAIL_SESSION_COOKIE_NAME", "OCEANWAY_RETAIL_PORTAL_SESSION_COOKIE_NAME"] as const;
const MAX_RETAIL_RESPONSE_BYTES = 8 * 1024 * 1024;
const MAX_RETAIL_REQUEST_BODY_BYTES = 1 * 1024 * 1024;
const MAX_RETAIL_PATH_LENGTH = 2_048;
const REQUEST_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const COOKIE_NAME_PATTERN = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;
const COOKIE_VALUE_PATTERN = /^[\x21\x23-\x2B\x2D-\x3A\x3C-\x5B\x5D-\x7E]{1,4096}$/;
const PUBLIC_UPSTREAM_ERROR_CODES = new Set([
    "session_required",
    "session_invalid",
    "key_not_found",
    "usage_not_found",
    "invalid_key_configuration",
    "invalid_request_id",
    "invalid_request_error",
    "models_unavailable",
    "keys_unavailable",
    "usage_unavailable",
    "service_unavailable",
]);

export type RetailRequestMethod = "GET" | "POST" | "DELETE";

export interface RetailTransportRequest {
    path: string;
    method?: RetailRequestMethod;
    expectedStatus?: number | readonly number[];
    body?: unknown;
    idempotencyKey?: string;
    requestId?: string;
    signal?: AbortSignal;
}

export type RetailSafeFetcher = (input: string | URL, init?: RequestInit, options?: { allowCredentials?: boolean }) => Promise<Response>;

export interface RetailRuntimeTransportOptions {
    /** A fully qualified Retail API origin; defaults to OCEANWAY_RETAIL_API_ORIGIN. */
    origin?: string;
    /** The value of the Retail Portal session cookie (not a VOZEB session). */
    portalSessionCookie?: string | null;
    /** Alias for portalSessionCookie for route adapters. */
    sessionCookie?: string | null;
    /** A raw incoming Cookie header. Only the configured portal cookie is copied. */
    cookie?: string | null;
    sessionCookieName?: string;
    requestId?: string;
    signal?: AbortSignal;
    fetcher?: RetailSafeFetcher;
}

export interface RetailRuntimeTransport {
    request<T>(request: RetailTransportRequest, parse: RetailParser<T>): Promise<RetailResult<T>>;
}

/**
 * Build the only outbound transport used by the Retail Portal adapters.
 * It deliberately accepts a session value instead of a Request so callers
 * cannot accidentally forward VOZEB's own cookie jar or arbitrary headers.
 */
export function createRetailRuntimeTransport(options: RetailRuntimeTransportOptions = {}): RetailRuntimeTransport {
    const fetcher = options.fetcher ?? fetchSafeOutbound;
    const defaultRequestId = normalizeRequestId(options.requestId);
    const sessionCookieName = resolveSessionCookieName(options.sessionCookieName);

    return {
        request<T>(request: RetailTransportRequest, parse: RetailParser<T>) {
            const requestId = normalizeRequestId(request?.requestId) ?? defaultRequestId ?? createRequestId();
            const requestWithId = request && typeof request === "object" ? { ...request, requestId } : { path: "", requestId };
            return executeRetailRequest(requestWithId, parse, { ...options, fetcher, sessionCookieName });
        },
    };
}

export async function requestRetail<T>(request: RetailTransportRequest, parse: RetailParser<T>, options: RetailRuntimeTransportOptions = {}): Promise<RetailResult<T>> {
    return createRetailRuntimeTransport(options).request(request, parse);
}

async function executeRetailRequest<T>(request: RetailTransportRequest & { requestId: string }, parse: RetailParser<T>, options: RetailRuntimeTransportOptions & { fetcher: RetailSafeFetcher; sessionCookieName: string }): Promise<RetailResult<T>> {
    const requestId = request.requestId;
    const requestValidation = validateTransportRequest(request, parse);
    if (requestValidation) return failureResult(requestId, "invalid_request", requestValidation.code, requestValidation.message, 400, false);

    const cookieHeader = buildSessionCookieHeader(options, options.sessionCookieName);
    if (!cookieHeader) return failureResult(requestId, "session_required", "retail_session_required", "Retail 登录状态不可用，请重新登录后重试。");

    const configuredOrigin = options.origin ?? process.env.OCEANWAY_RETAIL_API_ORIGIN;
    if (!configuredOrigin?.trim()) {
        return failureResult(requestId, "not_configured", "retail_origin_not_configured", "Retail 服务尚未配置。", undefined, false);
    }

    let target: string;
    try {
        target = resolveRetailGatewayUrl(request.path, configuredOrigin);
    } catch (error) {
        const message = error instanceof Error ? error.message : "";
        const code = message.includes("origin") || message.includes("configured") ? "retail_origin_invalid" : "retail_path_invalid";
        return failureResult(requestId, "not_configured", code, "Retail 服务地址配置无效。", undefined, false);
    }

    const method = request.method ?? "GET";
    if (method === "GET" && request.body !== undefined) return failureResult(requestId, "invalid_request", "retail_get_body_not_allowed", "Retail 请求参数无效。", 400, false);

    let body: string | undefined;
    if (request.body !== undefined) {
        try {
            body = JSON.stringify(request.body);
        } catch {
            return failureResult(requestId, "invalid_request", "retail_body_invalid", "Retail 请求参数无效。", 400, false);
        }
        if (body === undefined) return failureResult(requestId, "invalid_request", "retail_body_invalid", "Retail 请求参数无效。", 400, false);
        if (new TextEncoder().encode(body).byteLength > MAX_RETAIL_REQUEST_BODY_BYTES) return failureResult(requestId, "invalid_request", "retail_body_too_large", "Retail 请求参数过大。", 413, false);
    }

    const headers = new Headers({ accept: "application/json", "cache-control": "no-store", cookie: cookieHeader, "x-request-id": requestId });
    if (body !== undefined) headers.set("content-type", "application/json");
    if (request.idempotencyKey) {
        const idempotencyKey = normalizeHeaderValue(request.idempotencyKey, 256);
        if (!idempotencyKey) return failureResult(requestId, "invalid_request", "retail_idempotency_key_invalid", "Retail 请求参数无效。", 400, false);
        headers.set("idempotency-key", idempotencyKey);
    }

    let response: Response;
    try {
        response = await options.fetcher(
            target,
            {
                method,
                headers,
                body,
                cache: "no-store",
                redirect: "manual",
                signal: request.signal ?? options.signal,
            },
            { allowCredentials: false },
        );
    } catch (error) {
        if (error instanceof UnsafeOutboundUrlError) return failureResult(requestId, "transport", "retail_outbound_blocked", "Retail 服务地址不允许访问。", undefined, false);
        if (request.signal?.aborted || options.signal?.aborted) return failureResult(requestId, "transport", "retail_request_aborted", "Retail 请求已取消。", undefined, false);
        return failureResult(requestId, "service_unavailable", "retail_transport_unavailable", "Retail 服务暂时不可用，请稍后重试。", undefined, true);
    }

    if (request.expectedStatus !== undefined) {
        const expected = Array.isArray(request.expectedStatus) ? request.expectedStatus : [request.expectedStatus];
        if (!expected.includes(response.status)) {
            await response.body?.cancel().catch(() => undefined);
            return failureResult(requestId, "upstream", "retail_unexpected_status", "Retail 服务返回了无法识别的结果。", response.status, response.status >= 500);
        }
    }

    const payloadResult = await readJsonPayload(response);
    if (!payloadResult.ok) {
        // Preserve the HTTP classification for an error response even when an
        // upstream proxy returns HTML or an empty body. The body is never
        // copied into the public result.
        if (!response.ok && payloadResult.failure.kind === "invalid_response" && payloadResult.failure.code === "retail_response_not_json") return failureResultFromResponse(requestId, response.status, undefined);
        if (!response.ok && payloadResult.failure.kind === "transport") return failureResultFromResponse(requestId, response.status, undefined);
        return failureResult(requestId, payloadResult.failure.kind, payloadResult.failure.code, payloadResult.failure.message, response.status, payloadResult.failure.retryable);
    }
    if (!response.ok) return failureResultFromResponse(requestId, response.status, payloadResult.payload);

    try {
        return { ok: true, data: parse(payloadResult.payload), requestId };
    } catch (error) {
        const code = error && typeof error === "object" && "code" in error && typeof error.code === "string" ? error.code : "invalid_response";
        return failureResult(requestId, "invalid_response", code, "Retail 服务返回的数据无法识别。", response.status, false);
    }
}

async function readJsonPayload(response: Response): Promise<{ ok: true; payload: unknown } | { ok: false; failure: RetailFailure }> {
    const contentLength = Number(response.headers.get("content-length"));
    if (Number.isFinite(contentLength) && contentLength > MAX_RETAIL_RESPONSE_BYTES) {
        await response.body?.cancel().catch(() => undefined);
        return { ok: false, failure: { kind: "response_too_large", code: "retail_response_too_large", message: "Retail 服务响应过大。", retryable: false } };
    }
    if (response.status === 204) return { ok: true, payload: undefined };

    const textResult = await readBoundedResponseText(response);
    if (!textResult.ok) {
        if (textResult.failure.kind === "response_too_large") return textResult;
        return { ok: false, failure: { kind: "transport", code: "retail_response_unreadable", message: "Retail 服务响应不可读取。", retryable: true } };
    }
    const text = textResult.text;
    if (!text.trim()) return { ok: true, payload: undefined };
    try {
        return { ok: true, payload: JSON.parse(text) as unknown };
    } catch {
        return { ok: false, failure: { kind: "invalid_response", code: "retail_response_not_json", message: "Retail 服务返回的数据无法识别。", retryable: false } };
    }
}

/** Read chunked responses without ever buffering more than the configured cap. */
async function readBoundedResponseText(response: Response): Promise<{ ok: true; text: string } | { ok: false; failure: RetailFailure }> {
    if (!response.body) {
        try {
            const text = await response.text();
            if (new TextEncoder().encode(text).byteLength > MAX_RETAIL_RESPONSE_BYTES) return { ok: false, failure: { kind: "response_too_large", code: "retail_response_too_large", message: "Retail 服务响应过大。", retryable: false } };
            return { ok: true, text };
        } catch {
            return { ok: false, failure: { kind: "transport", code: "retail_response_unreadable", message: "Retail 服务响应不可读取。", retryable: true } };
        }
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    const chunks: string[] = [];
    let bytes = 0;
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            bytes += value.byteLength;
            if (bytes > MAX_RETAIL_RESPONSE_BYTES) {
                await reader.cancel().catch(() => undefined);
                return { ok: false, failure: { kind: "response_too_large", code: "retail_response_too_large", message: "Retail 服务响应过大。", retryable: false } };
            }
            chunks.push(decoder.decode(value, { stream: true }));
        }
        chunks.push(decoder.decode());
        return { ok: true, text: chunks.join("") };
    } catch {
        await reader.cancel().catch(() => undefined);
        return { ok: false, failure: { kind: "transport", code: "retail_response_unreadable", message: "Retail 服务响应不可读取。", retryable: true } };
    }
}

function failureResultFromResponse(requestId: string, status: number, payload: unknown): RetailResult<never> {
    const upstreamCode = publicUpstreamErrorCode(readErrorCode(payload));
    const kind = status === 401 ? "unauthorized" : status === 403 ? "forbidden" : status === 404 ? "not_found" : status >= 500 || status === 429 ? "service_unavailable" : "upstream";
    const code = upstreamCode || `retail_http_${status}`;
    const retryable = status === 408 || status === 425 || status === 429 || status >= 500;
    return failureResult(requestId, kind, code, publicFailureMessage(upstreamCode, status), status, retryable);
}

function failureResult<T>(requestId: string, kind: RetailFailure["kind"], code: string, message: string, status?: number, retryable?: boolean): RetailResult<T> {
    return { ok: false, requestId, failure: { kind, code, message, ...(status === undefined ? {} : { status }), ...(retryable === undefined ? {} : { retryable }), requestId } };
}

function publicFailureMessage(code: string | undefined, status: number) {
    switch (code) {
        case "session_required":
        case "session_invalid":
            return "登录状态已失效，请重新登录后继续。";
        case "key_not_found":
        case "usage_not_found":
            return "请求的资源不存在，或你无权查看。";
        case "invalid_key_configuration":
        case "invalid_request_id":
        case "invalid_request_error":
            return "提交的内容不符合要求，请检查后重试。";
        case "models_unavailable":
        case "keys_unavailable":
        case "usage_unavailable":
        case "service_unavailable":
            return "Retail 服务暂时不可用，请稍后重试。";
        default:
            return status >= 500 || status === 429 ? "Retail 服务暂时不可用，请稍后重试。" : "Retail 请求未完成，请稍后重试。";
    }
}

function readErrorCode(payload: unknown) {
    if (!isRecord(payload)) return undefined;
    const error = isRecord(payload.error) ? payload.error : payload;
    return typeof error.code === "string" && error.code.length <= 128 ? error.code : undefined;
}

function publicUpstreamErrorCode(code: string | undefined) {
    return code && PUBLIC_UPSTREAM_ERROR_CODES.has(code) ? code : undefined;
}

function validateTransportRequest(request: RetailTransportRequest, parse: RetailParser<unknown>): { code: string; message: string } | null {
    if (!request || typeof request !== "object" || typeof request.path !== "string" || !request.path || request.path.length > MAX_RETAIL_PATH_LENGTH) return { code: "retail_request_invalid", message: "Retail 请求参数无效。" };
    if (request.method !== undefined && request.method !== "GET" && request.method !== "POST" && request.method !== "DELETE") return { code: "retail_method_invalid", message: "Retail 请求参数无效。" };
    if (typeof parse !== "function") return { code: "retail_parser_invalid", message: "Retail 请求参数无效。" };
    const separator = request.path.indexOf("?");
    const pathname = separator < 0 ? request.path : request.path.slice(0, separator);
    const query = separator < 0 ? "" : request.path.slice(separator + 1);
    const pathSegments = pathname.split("/");
    if (
        !pathname.startsWith("/portal/v1/") ||
        pathSegments.some((segment) => segment === "." || segment === "..") ||
        pathname.includes("\\") ||
        pathname.includes("#") ||
        /%(?:2e|2f|5c)/i.test(pathname) ||
        /[\u0000-\u001f\u007f-\u009f]/.test(request.path) ||
        query.includes("#") ||
        query.includes("?")
    )
        return { code: "retail_path_invalid", message: "Retail 请求地址无效。" };
    const queryValidation = validatePortalEndpoint(pathname, query, request.method ?? "GET");
    if (queryValidation) return queryValidation;
    return null;
}

function validatePortalEndpoint(pathname: string, query: string, method: RetailRequestMethod): { code: string; message: string } | null {
    let allowedQuery: readonly string[];
    let allowedMethods: readonly RetailRequestMethod[];
    if (pathname === "/portal/v1/keys") {
        allowedQuery = [];
        allowedMethods = ["GET", "POST"];
    } else if (/^\/portal\/v1\/keys\/[^/]+\/secret$/.test(pathname)) {
        allowedQuery = [];
        allowedMethods = ["POST"];
    } else if (/^\/portal\/v1\/keys\/[^/]+$/.test(pathname)) {
        allowedQuery = [];
        allowedMethods = ["DELETE"];
    } else if (pathname === "/portal/v1/models") {
        allowedQuery = ["capability", "limit", "offset"];
        allowedMethods = ["GET"];
    } else if (pathname === "/portal/v1/usage") {
        allowedQuery = ["from", "to", "model", "key_id", "q", "source", "status", "sort", "limit", "offset"];
        allowedMethods = ["GET"];
    } else if (/^\/portal\/v1\/usage\/[^/]+$/.test(pathname)) {
        allowedQuery = [];
        allowedMethods = ["GET"];
    } else {
        return { code: "retail_endpoint_not_allowed", message: "Retail 请求地址不允许访问。" };
    }

    if (!allowedMethods.includes(method)) return { code: "retail_method_not_allowed", message: "Retail 请求方法不允许。" };

    if (!query) return null;
    let params: URLSearchParams;
    try {
        params = new URLSearchParams(query);
    } catch {
        return { code: "retail_query_invalid", message: "Retail 请求参数无效。" };
    }
    const allowed = new Set(allowedQuery);
    for (const key of new Set(params.keys())) {
        if (!allowed.has(key) || params.getAll(key).length !== 1) return { code: "retail_query_invalid", message: "Retail 请求参数无效。" };
    }
    return null;
}

function buildSessionCookieHeader(options: RetailRuntimeTransportOptions, cookieName: string) {
    if (!cookieName) return null;
    const rawValue = options.portalSessionCookie ?? options.sessionCookie;
    if (typeof rawValue === "string" && rawValue.trim()) {
        const trimmed = rawValue.trim();
        const value = trimmed.startsWith(`${cookieName}=`) ? trimmed.slice(cookieName.length + 1) : trimmed;
        if (isSafeCookieValue(value)) return `${cookieName}=${value}`;
        return null;
    }
    const rawHeader = options.cookie;
    if (typeof rawHeader === "string") {
        const value = extractCookieValue(rawHeader, cookieName);
        return value ? `${cookieName}=${value}` : null;
    }
    return null;
}

function extractCookieValue(header: string, cookieName: string) {
    if (!header || /[\r\n]/.test(header)) return null;
    let matches = 0;
    let matchedValue: string | null = null;
    for (const part of header.split(";")) {
        const separator = part.indexOf("=");
        if (separator < 1) continue;
        const name = part.slice(0, separator).trim();
        if (name !== cookieName) continue;
        const value = part.slice(separator + 1).trim();
        matches += 1;
        if (!isSafeCookieValue(value)) return null;
        matchedValue = value;
    }
    return matches === 1 ? matchedValue : null;
}

function isSafeCookieValue(value: string) {
    return COOKIE_VALUE_PATTERN.test(value);
}

function resolveSessionCookieName(explicit?: string) {
    const configuredNames = (explicit !== undefined ? [explicit] : SESSION_COOKIE_ENV_NAMES.map((name) => process.env[name])).map((value) => value?.trim()).filter((value): value is string => Boolean(value));
    if (configuredNames.some((value) => !COOKIE_NAME_PATTERN.test(value) || value === "vozeb_pro_session")) return "";
    if (new Set(configuredNames).size > 1) return "";
    return configuredNames[0] || DEFAULT_SESSION_COOKIE_NAME;
}

function normalizeRequestId(value: string | undefined) {
    const normalized = value?.trim();
    return normalized && REQUEST_ID_PATTERN.test(normalized) ? normalized : undefined;
}

function createRequestId() {
    return `ow_${crypto.randomUUID()}`;
}

function normalizeHeaderValue(value: string, maxLength: number) {
    const normalized = value.trim();
    return normalized && normalized.length <= maxLength && !/[\u0000-\u001f\u007f-\u009f]/.test(normalized) ? normalized : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
