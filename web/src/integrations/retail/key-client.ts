import { randomUUID } from "node:crypto";

import { isRetailDateTime, isRetailUuid, parseRetailApiKey, parseRetailCreatedApiKey, parseRetailKeySecret, RetailContractError, type RetailApiKey, type RetailCreatedApiKey, type RetailKeySecret, type RetailResult } from "./contracts";
import { retailKeyPath, retailKeySecretPath, RETAIL_PORTAL_PATHS } from "./endpoints";
import type { RetailRuntimeTransport, RetailTransportRequest } from "@/lib/server/retail-runtime-transport";

export interface RetailKeyCreateInput {
    name: string;
    expires_at?: string | null;
    ip_allowlist?: string[];
    ip_denylist?: string[];
    requests_per_minute?: number | null;
    max_concurrency?: number | null;
    security_limit_credit_usd?: string | null;
}

export interface RetailClientRequestOptions {
    signal?: AbortSignal;
    requestId?: string;
    idempotencyKey?: string;
}

export interface RetailKeyClient {
    listKeys(options?: RetailClientRequestOptions): Promise<RetailResult<RetailApiKey[]>>;
    createKey(input: RetailKeyCreateInput, options?: RetailClientRequestOptions): Promise<RetailResult<RetailCreatedApiKey>>;
    revealKey(keyId: string, options?: RetailClientRequestOptions): Promise<RetailResult<RetailKeySecret>>;
    deleteKey(keyId: string, options?: RetailClientRequestOptions): Promise<RetailResult<null>>;
}

export function createRetailKeyClient(transport: RetailRuntimeTransport): RetailKeyClient {
    return {
        listKeys: (options) => transport.request(requestFor(RETAIL_PORTAL_PATHS.keys, "GET", options), parseKeyList),
        createKey: (input, options) => {
            const normalized = normalizeCreateInput(input);
            if (!normalized.ok) return Promise.resolve(invalidResult(options?.requestId, normalized.code));
            if (options?.idempotencyKey !== undefined && !isSafeHeaderValue(options.idempotencyKey, 128)) return Promise.resolve(invalidResult(options.requestId, "invalid_idempotency_key"));
            return transport.request(requestFor(RETAIL_PORTAL_PATHS.keys, "POST", options, normalized.value, options?.idempotencyKey ?? `ow-key-${randomUUID()}`), parseRetailCreatedApiKey);
        },
        revealKey: (keyId, options) => {
            if (!isRetailUuid(typeof keyId === "string" ? keyId.trim() : "")) return Promise.resolve(invalidResult(options?.requestId, "invalid_key_id"));
            const path = safePath(() => retailKeySecretPath(keyId));
            if (!path.ok) return Promise.resolve(invalidResult(options?.requestId, "invalid_key_id"));
            const normalizedKeyId = typeof keyId === "string" ? keyId.trim() : "";
            return transport.request(requestFor(path.value, "POST", options), (payload) => {
                const secret = parseRetailKeySecret(payload);
                if (secret.key_id !== normalizedKeyId) throw new RetailContractError("API Key secret does not match the requested key", "key_id_mismatch");
                return secret;
            });
        },
        deleteKey: (keyId, options) => {
            if (!isRetailUuid(typeof keyId === "string" ? keyId.trim() : "")) return Promise.resolve(invalidResult(options?.requestId, "invalid_key_id"));
            const path = safePath(() => retailKeyPath(keyId));
            if (!path.ok) return Promise.resolve(invalidResult(options?.requestId, "invalid_key_id"));
            return transport.request({ ...requestFor(path.value, "DELETE", options), expectedStatus: 204 }, () => null);
        },
    };
}

function parseKeyList(payload: unknown): RetailApiKey[] {
    const data = unwrapList(payload);
    if (!Array.isArray(data)) throw new Error("invalid API key list");
    return data.map(parseRetailApiKey);
}

function unwrapList(payload: unknown) {
    if (isRecord(payload) && "data" in payload) {
        const nested = payload.data;
        if (isRecord(nested) && "data" in nested) return nested.data;
        return nested;
    }
    return payload;
}

function normalizeCreateInput(input: RetailKeyCreateInput): { ok: true; value: RetailKeyCreateInput } | { ok: false; code: string } {
    if (!input || typeof input.name !== "string") return { ok: false, code: "invalid_key_name" };
    const name = input.name.trim();
    if (!name || [...name].length > 80) return { ok: false, code: "invalid_key_name" };
    const result: RetailKeyCreateInput = { name };
    if (input.expires_at !== undefined) {
        if (input.expires_at !== null && !isRetailDateTime(input.expires_at)) return { ok: false, code: "invalid_key_expiry" };
        result.expires_at = input.expires_at;
    }
    for (const field of ["ip_allowlist", "ip_denylist"] as const) {
        const value = input[field];
        if (value !== undefined) {
            if (!Array.isArray(value) || value.length > 64 || value.some((item) => typeof item !== "string" || /[\u0000-\u001f\u007f]/.test(item))) return { ok: false, code: `invalid_${field}` };
            result[field] = [...value];
        }
    }
    for (const field of ["requests_per_minute", "max_concurrency"] as const) {
        const value = input[field];
        if (value !== undefined) {
            if (value !== null && (!Number.isSafeInteger(value) || value < 1 || value > 100_000)) return { ok: false, code: `invalid_${field}` };
            result[field] = value;
        }
    }
    if (input.security_limit_credit_usd !== undefined) {
        if (input.security_limit_credit_usd !== null && (typeof input.security_limit_credit_usd !== "string" || !/^[0-9]+(?:\.[0-9]{1,8})?$/.test(input.security_limit_credit_usd) || !hasPositiveDecimalValue(input.security_limit_credit_usd)))
            return { ok: false, code: "invalid_quota_limit" };
        result.security_limit_credit_usd = input.security_limit_credit_usd;
    }
    return { ok: true, value: result };
}

function requestFor(path: string, method: RetailTransportRequest["method"], options?: RetailClientRequestOptions, body?: unknown, idempotencyKey?: string): RetailTransportRequest {
    return { path, method, body, signal: options?.signal, requestId: options?.requestId, ...(idempotencyKey ? { idempotencyKey } : {}) };
}

function safePath(factory: () => string): { ok: true; value: string } | { ok: false } {
    try {
        return { ok: true, value: factory() };
    } catch {
        return { ok: false };
    }
}

function invalidResult<T>(requestId: string | undefined, code: string): RetailResult<T> {
    const id = requestId || `ow_${randomUUID()}`;
    return { ok: false, requestId: id, failure: { kind: "invalid_request", code, message: "Retail 请求参数无效。", status: 400, requestId: id, retryable: false } };
}

function hasPositiveDecimalValue(value: string) {
    const normalized = value.startsWith("+") ? value.slice(1) : value;
    return /[1-9]/.test(normalized.replace(".", ""));
}

function isSafeHeaderValue(value: unknown, maxLength: number): value is string {
    return typeof value === "string" && value.length >= 8 && value.length <= maxLength && /^[!-~]+$/.test(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
