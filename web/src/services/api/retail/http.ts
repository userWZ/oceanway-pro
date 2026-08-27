import type { RetailFailure } from "@/integrations/retail/contracts";

export class RetailApiError extends Error {
    readonly code: string;
    readonly status?: number;
    readonly requestId?: string;
    readonly kind?: RetailFailure["kind"];

    constructor(message: string, details: { code?: string; status?: number; requestId?: string; kind?: RetailFailure["kind"] } = {}) {
        super(message);
        this.name = "RetailApiError";
        this.code = details.code || "request_failed";
        this.status = details.status;
        this.requestId = details.requestId;
        this.kind = details.kind;
    }
}

export async function requestRetailJson<T>(input: string, init: RequestInit = {}, parse: (payload: unknown) => T): Promise<T> {
    let response: Response;
    try {
        response = await fetch(input, {
            ...init,
            credentials: "same-origin",
            cache: "no-store",
            headers: { accept: "application/json", ...(init.headers || {}) },
        });
    } catch {
        throw new RetailApiError("Retail 服务暂时不可用", { code: "service_unavailable", kind: "service_unavailable" });
    }

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
        const error = readError(payload);
        throw new RetailApiError(error.message, {
            code: error.code,
            status: response.status,
            requestId: error.requestId || response.headers.get("x-request-id") || undefined,
            kind: error.kind,
        });
    }

    try {
        return parse(payload);
    } catch (error) {
        if (error instanceof RetailApiError) throw error;
        throw new RetailApiError("Retail 服务返回的数据无法识别", { code: "invalid_response", status: response.status, kind: "unknown" });
    }
}

export function unwrapData(payload: unknown): unknown {
    if (isRecord(payload) && "data" in payload) return payload.data;
    return payload;
}

export function readError(payload: unknown): { code: string; message: string; requestId?: string; kind?: RetailFailure["kind"] } {
    const record = isRecord(payload) ? payload : {};
    const error = isRecord(record.error) ? record.error : record;
    const code = typeof error.code === "string" ? error.code : "request_failed";
    const message = typeof error.message === "string" ? error.message : "Retail 请求失败";
    const requestId = typeof record.request_id === "string" ? record.request_id : typeof record.requestId === "string" ? record.requestId : undefined;
    return { code, message, requestId };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
