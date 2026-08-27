import { randomUUID } from "node:crypto";

import { isRetailDateTime, isRetailUuid, parseRetailUsageDetail, parseRetailUsageReport, type RetailResult, type RetailUsageDetail, type RetailUsageListQuery, type RetailUsageReport } from "./contracts";
import { retailUsageDetailPath, retailUsagePath } from "./endpoints";
import type { RetailClientRequestOptions } from "./key-client";
import type { RetailRuntimeTransport } from "@/lib/server/retail-runtime-transport";

const USAGE_REQUEST_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{7,127}$/;
const MAX_USAGE_RANGE_MS = 366 * 24 * 60 * 60 * 1000;
const DEFAULT_USAGE_RANGE_MS = 30 * 24 * 60 * 60 * 1000;

export interface RetailUsageClient {
    listUsage(query?: RetailUsageListQuery, options?: RetailClientRequestOptions): Promise<RetailResult<RetailUsageReport>>;
    getUsageDetail(requestId: string, options?: RetailClientRequestOptions): Promise<RetailResult<RetailUsageDetail>>;
}

export function createRetailUsageClient(transport: RetailRuntimeTransport): RetailUsageClient {
    return {
        listUsage(query = {}, options) {
            if (!validUsageQuery(query)) return Promise.resolve(invalidResult(options?.requestId, "invalid_usage_query"));
            return transport.request({ path: retailUsagePath(query), method: "GET", signal: options?.signal, requestId: options?.requestId }, parseRetailUsageReport);
        },
        getUsageDetail(requestId, options) {
            const normalized = typeof requestId === "string" ? requestId.trim() : "";
            if (!USAGE_REQUEST_ID_PATTERN.test(normalized)) return Promise.resolve(invalidResult(options?.requestId, "invalid_request_id"));
            return transport.request({ path: retailUsageDetailPath(normalized), method: "GET", signal: options?.signal, requestId: options?.requestId }, parseRetailUsageDetail);
        },
    };
}

function validUsageQuery(query: RetailUsageListQuery) {
    if (!query || typeof query !== "object" || Array.isArray(query)) return false;
    const now = Date.now();
    const from = parseUsageBoundary(query.from, now - DEFAULT_USAGE_RANGE_MS);
    const to = parseUsageBoundary(query.to, now + 5_000);
    if (from === null || to === null || !(to > from) || to - from > MAX_USAGE_RANGE_MS || to > now + 5 * 60 * 1000) return false;
    for (const field of ["from", "to", "model", "key_id", "q"] as const) {
        const value = query[field];
        if (value === undefined) continue;
        if (typeof value !== "string" || (field === "model" ? new TextEncoder().encode(value).byteLength : [...value].length) > 160 || /[\u0000-\u001f\u007f-\u009f]/.test(value)) return false;
        const normalized = value.trim();
        if ((field === "from" || field === "to") && normalized && !isRetailDateTime(normalized)) return false;
        if (field === "key_id" && normalized && !isRetailUuid(normalized)) return false;
    }
    if (query.source !== undefined && query.source !== "web" && query.source !== "api") return false;
    if (query.status !== undefined && !["created", "reserved", "dispatched", "settled", "released", "reconciliation_required"].includes(query.status)) return false;
    if (query.sort !== undefined && !["occurred_at_desc", "occurred_at_asc", "cost_desc", "cost_asc"].includes(query.sort)) return false;
    if (query.limit !== undefined && (!Number.isSafeInteger(query.limit) || query.limit < 1 || query.limit > 100)) return false;
    if (query.offset !== undefined && (!Number.isSafeInteger(query.offset) || query.offset < 0 || query.offset > 10_000)) return false;
    return true;
}

function parseUsageBoundary(value: unknown, fallback: number): number | null {
    if (value === undefined) return fallback;
    if (typeof value !== "string") return null;
    if (value.trim() === "") return fallback;
    const normalized = value.trim();
    return isRetailDateTime(normalized) ? Date.parse(normalized) : null;
}

function invalidResult<T>(requestId: string | undefined, code: string): RetailResult<T> {
    const id = requestId || `ow_${randomUUID()}`;
    return { ok: false, requestId: id, failure: { kind: "invalid_request", code, message: "用量查询参数无效。", status: 400, requestId: id, retryable: false } };
}
