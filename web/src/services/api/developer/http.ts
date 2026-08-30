export class DeveloperApiError extends Error {
    readonly code: string;
    readonly status?: number;

    constructor(message: string, details: { code?: string; status?: number } = {}) {
        super(message);
        this.name = "DeveloperApiError";
        this.code = details.code || "request_failed";
        this.status = details.status;
    }
}

export async function requestDeveloperJson<T>(input: string, init: RequestInit, parse: (payload: unknown) => T): Promise<T> {
    let response: Response;
    try {
        response = await fetch(input, { ...init, credentials: "same-origin", cache: "no-store", headers: { accept: "application/json", ...(init.headers || {}) } });
    } catch {
        throw new DeveloperApiError("服务暂时不可用", { code: "service_unavailable" });
    }
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
        const body = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
        throw new DeveloperApiError(typeof body.msg === "string" ? body.msg : "请求失败", { code: typeof body.code === "number" ? String(body.code) : "request_failed", status: response.status });
    }
    try {
        return parse(payload);
    } catch {
        throw new DeveloperApiError("服务返回的数据无法识别", { code: "invalid_response", status: response.status });
    }
}

export async function requestDeveloperVoid(input: string, init: RequestInit): Promise<void> {
    let response: Response;
    try {
        response = await fetch(input, { ...init, credentials: "same-origin", cache: "no-store", headers: { accept: "application/json", ...(init.headers || {}) } });
    } catch {
        throw new DeveloperApiError("服务暂时不可用", { code: "service_unavailable" });
    }
    if (response.ok) return;
    const payload = await response.json().catch(() => null);
    const body = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
    throw new DeveloperApiError(typeof body.msg === "string" ? body.msg : "请求失败", { code: typeof body.code === "number" ? String(body.code) : "request_failed", status: response.status });
}
