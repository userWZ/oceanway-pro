import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    getCurrentUser: vi.fn(),
    getRetailPortalCookieHeader: vi.fn(),
    createRetailServerAdapterBundle: vi.fn(),
    listKeys: vi.fn(),
    createKey: vi.fn(),
    revealKey: vi.fn(),
    deleteKey: vi.fn(),
    listModels: vi.fn(),
    listUsage: vi.fn(),
    getUsageDetail: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/lib/server/retail-route-response", () => ({
    runRetailRoute: async (_request: Request, handler: () => Response | Promise<Response>) => handler(),
    getRetailPortalCookieHeader: mocks.getRetailPortalCookieHeader,
    retailRequestId: () => "ow-route",
    readRetailQuery: (request: Request, allowedKeys: readonly string[]) => {
        const params = new URL(request.url).searchParams;
        const allowed = new Set(allowedKeys);
        for (const key of new Set(params.keys())) {
            if (!allowed.has(key) || params.getAll(key).length !== 1) {
                return new Response(JSON.stringify({ error: { code: "invalid_query", message: "查询参数无效。" } }), { status: 422, headers: { "cache-control": "no-store", "x-request-id": "ow-route" } });
            }
        }
        return params;
    },
    retailIdentityBridgeRequiredResponse: (_request: Request) =>
        new Response(JSON.stringify({ error: { code: "retail_identity_bridge_required", message: "开发者服务尚未连接，请联系管理员。" } }), { status: 503, headers: { "cache-control": "no-store", "x-request-id": "ow-route" } }),
    retailEarlyFailureResponse: (_request: Request, code: string, message: string, status: number) =>
        new Response(JSON.stringify({ error: { code, message }, request_id: "ow-route" }), { status, headers: { "cache-control": "no-store", "x-request-id": "ow-route" } }),
    retailResultResponse: (result: { ok: boolean; data?: unknown; failure?: { code: string; message: string; status?: number; requestId?: string }; requestId?: string }, options: { status?: number; empty?: boolean } = {}) => {
        if (!result.ok) {
            const failure = result.failure!;
            return new Response(JSON.stringify({ error: { code: failure.code, message: failure.message } }), { status: failure.status || 503, headers: { "cache-control": "no-store", ...(failure.requestId ? { "x-request-id": failure.requestId } : {}) } });
        }
        if (options.empty) return new Response(null, { status: options.status || 204, headers: { "cache-control": "no-store" } });
        return new Response(JSON.stringify({ data: result.data }), { status: options.status || 200, headers: { "cache-control": "private, no-store", ...(result.requestId ? { "x-request-id": result.requestId } : {}) } });
    },
}));
vi.mock("@/lib/server/retail-adapter-factory", () => ({ createRetailServerAdapterBundle: mocks.createRetailServerAdapterBundle }));

import { GET as getKeys, POST as postKeys } from "./keys/route";
import { DELETE as deleteKey } from "./keys/[keyId]/route";
import { POST as revealKey } from "./keys/[keyId]/secret/route";
import { GET as getModels } from "./models/route";
import { GET as getUsage } from "./usage/route";
import { GET as getUsageDetail } from "./usage/[requestId]/route";

const success = (data: unknown, requestId = "ow-route") => ({ ok: true, data, requestId });

describe("Retail Portal route handlers", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.getCurrentUser.mockResolvedValue({ id: "user-one", role: "user" });
        mocks.getRetailPortalCookieHeader.mockResolvedValue("oceanway_session=portal-one");
        mocks.createRetailServerAdapterBundle.mockReturnValue({
            portal: {
                listKeys: mocks.listKeys,
                createKey: mocks.createKey,
                revealKey: mocks.revealKey,
                deleteKey: mocks.deleteKey,
                listModels: mocks.listModels,
                listUsage: mocks.listUsage,
                getUsageDetail: mocks.getUsageDetail,
            },
        });
        mocks.listKeys.mockResolvedValue(success([]));
        mocks.createKey.mockResolvedValue(success({ id: "key-one", secret: "sk-rt-secret" }));
        mocks.revealKey.mockResolvedValue(success({ key_id: "key-one", secret: "sk-rt-secret" }));
        mocks.deleteKey.mockResolvedValue(success(null));
        mocks.listModels.mockResolvedValue(success({ data: [], page: { limit: 24, offset: 0 } }));
        mocks.listUsage.mockResolvedValue(success({ from: "a", to: "b", items: [], aggregates: [], page: { limit: 20, offset: 0 }, total_retail_cost: { currency: "USD_CREDIT", amount: "0" } }));
        mocks.getUsageDetail.mockResolvedValue(success({ request_id: "req-000001" }));
    });

    it("requires the VOZEB user session before touching Retail", async () => {
        mocks.getCurrentUser.mockResolvedValue(null);

        const response = await getKeys(new Request("http://localhost/api/retail/portal/keys"));

        expect(response.status).toBe(401);
        expect(response.headers.get("x-request-id")).toBe("ow-route");
        expect(mocks.createRetailServerAdapterBundle).not.toHaveBeenCalled();
    });

    it("rejects unknown and duplicate query parameters before touching Retail", async () => {
        const unknown = await getModels(new Request("http://localhost/api/retail/portal/models?channel=internal"));
        expect(unknown.status).toBe(422);
        const duplicate = await getUsage(new Request("http://localhost/api/retail/portal/usage?limit=20&limit=40"));
        expect(duplicate.status).toBe(422);
        expect(mocks.createRetailServerAdapterBundle).not.toHaveBeenCalled();
    });

    it("fails closed when the Retail identity bridge is unavailable", async () => {
        mocks.getRetailPortalCookieHeader.mockResolvedValue(undefined);

        const response = await getModels(new Request("http://localhost/api/retail/portal/models"));

        expect(response.status).toBe(503);
        expect(await response.json()).toMatchObject({ error: { message: "开发者服务尚未连接，请联系管理员。" } });
        expect(mocks.createRetailServerAdapterBundle).not.toHaveBeenCalled();
    });

    it("keeps key creation owner-scoped and forwards idempotency", async () => {
        const response = await postKeys(
            new Request("http://localhost/api/retail/portal/keys", { method: "POST", headers: { "content-type": "application/json", "Idempotency-Key": "intent-123456" }, body: JSON.stringify({ name: "本地脚本", secret: "ignored" }) }),
        );

        expect(response.status).toBe(201);
        expect(response.headers.get("cache-control")).toBe("private, no-store");
        expect(mocks.createKey).toHaveBeenCalledWith({ name: "本地脚本", secret: "ignored" }, { idempotencyKey: "intent-123456" });
        expect(mocks.createRetailServerAdapterBundle).toHaveBeenCalledWith(expect.objectContaining({ signal: expect.any(AbortSignal) }));
    });

    it("marks a secret retrieval response as non-cacheable", async () => {
        const response = await revealKey(new Request("http://localhost/api/retail/portal/keys/key-one/secret", { method: "POST" }), { params: Promise.resolve({ keyId: "key-one" }) });

        expect(response.status).toBe(200);
        expect(response.headers.get("pragma")).toBe("no-cache");
        expect(response.headers.get("cache-control")).toBe("private, no-store");
        expect(mocks.revealKey).toHaveBeenCalledWith("key-one");
    });

    it("keeps model filters and usage filters on their typed Portal calls", async () => {
        await getModels(new Request("http://localhost/api/retail/portal/models?capability=chat&limit=24&offset=48"));
        await getUsage(new Request("http://localhost/api/retail/portal/usage?source=api&status=settled&sort=cost_desc&limit=20&offset=40&q=req"));
        await getUsageDetail(new Request("http://localhost/api/retail/portal/usage/req-000001"), { params: Promise.resolve({ requestId: "req-000001" }) });

        expect(mocks.listModels).toHaveBeenCalledWith({ capability: "chat", limit: 24, offset: 48 });
        expect(mocks.listUsage).toHaveBeenCalledWith({ q: "req", source: "api", status: "settled", sort: "cost_desc", limit: 20, offset: 40 });
        expect(mocks.getUsageDetail).toHaveBeenCalledWith("req-000001");
    });

    it("returns 204 after the owner-scoped delete command", async () => {
        const response = await deleteKey(new Request("http://localhost/api/retail/portal/keys/key-one", { method: "DELETE" }), { params: Promise.resolve({ keyId: "key-one" }) });

        expect(response.status).toBe(204);
        expect(mocks.deleteKey).toHaveBeenCalledWith("key-one");
    });
});
