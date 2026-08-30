import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    authenticate: vi.fn(),
    guard: vi.fn(),
    listModels: vi.fn(),
    getSettings: vi.fn(),
    resolveModel: vi.fn(),
    proxyPost: vi.fn(),
}));

vi.mock("@/lib/server/developer-api-key-service", () => ({ authenticateDeveloperApiKey: mocks.authenticate }));
vi.mock("@/lib/server/developer-api-guard", () => ({ guardDeveloperApiRequest: mocks.guard }));
vi.mock("@/lib/server/developer-model-service", () => ({ listDeveloperModels: mocks.listModels }));
vi.mock("@/lib/auth/store", () => ({ getAuthSettings: mocks.getSettings }));
vi.mock("@/lib/server/logical-model-router", () => ({ resolveLogicalModel: mocks.resolveModel }));
vi.mock("@/lib/server/maintenance-auth", () => ({ maintenanceWorkerHeaders: (userId: string) => ({ authorization: "Bearer worker-secret", "x-vozeb-pro-worker-user-id": userId }) }));
vi.mock("@/lib/server/system-ai-billing", () => ({
    systemAiBillingHeaders: (model: string, id: string, upstream: string) => ({ "x-vozeb-pro-logical-model": model, "x-vozeb-pro-points-idempotency-key": id, "x-vozeb-pro-points-signature": "signed", "x-vozeb-pro-upstream-model": upstream }),
    systemAiIdempotencyKey: (_scope: string, ...parts: string[]) => `stable:${parts.join(":")}`,
}));
vi.mock("@/app/api/ai/system/[channelId]/[...path]/route", () => ({ POST: mocks.proxyPost }));

import { GET, POST } from "./route";

const authentication = { keyId: "key-one", userId: "user-one", ipAllowlist: [], ipDenylist: [], requestsPerMinute: 60, maxConcurrency: 8 };

describe("public developer API gateway", () => {
    beforeEach(() => {
        mocks.authenticate.mockReset().mockResolvedValue(authentication);
        mocks.guard.mockReset().mockResolvedValue({ allowed: true, remaining: 59, permit: { release: vi.fn(), wrap: (response: Response) => response } });
        mocks.listModels.mockReset().mockResolvedValue({ data: [{ id: "writer", display_name: "Writer", capabilities: ["chat", "responses"], points_per_request: "0.00000001" }], page: { limit: 200, offset: 0, total: 1 } });
        mocks.getSettings.mockReset().mockResolvedValue({ logicalModels: [{ id: "writer", enabled: true, capability: "text" }], systemChannels: [] });
        mocks.resolveModel.mockReset().mockReturnValue({ logicalModelId: "writer", upstreamModel: "vendor-writer", channelId: "new-api" });
        mocks.proxyPost
            .mockReset()
            .mockResolvedValue(new Response(JSON.stringify({ id: "completion-one", model: "vendor-writer" }), { status: 200, headers: { "content-type": "application/json", "x-vozeb-pro-upstream-url": "https://internal.invalid" } }));
    });

    it("requires a migrated or native API Key", async () => {
        const response = await GET(new Request("http://localhost/v1/models"), { params: Promise.resolve({ path: ["models"] }) });
        expect(response.status).toBe(401);
        expect(await response.json()).toMatchObject({ error: { code: "missing_api_key" } });
    });

    it("serves an OpenAI-compatible model list after Key authentication", async () => {
        const response = await GET(new Request("http://localhost/v1/models", { headers: { authorization: "Bearer sk-legacy" } }), { params: Promise.resolve({ path: ["models"] }) });
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ object: "list", data: [expect.objectContaining({ id: "writer", object: "model", owned_by: "oceanway", points_per_request: "0.00000001" })] });
    });

    it("routes a logical model through the existing billed proxy without forwarding the user Key", async () => {
        const response = await POST(
            new Request("http://localhost/v1/chat/completions", {
                method: "POST",
                headers: { authorization: "Bearer sk-legacy", "content-type": "application/json", "idempotency-key": "client-one" },
                body: JSON.stringify({ model: "writer", messages: [{ role: "user", content: "hello" }], stream: true }),
            }),
            { params: Promise.resolve({ path: ["chat", "completions"] }) },
        );
        expect(response.status).toBe(200);
        const [internalRequest, context] = mocks.proxyPost.mock.calls[0];
        expect(context).toEqual({ params: expect.any(Promise) });
        expect(internalRequest.url).toBe("http://localhost/api/ai/system/new-api/v1/chat/completions");
        expect(internalRequest.headers.get("authorization")).toBe("Bearer worker-secret");
        expect(internalRequest.headers.get("authorization")).not.toContain("sk-legacy");
        expect(internalRequest.headers.get("x-oceanway-developer-api-key-id")).toBe("key-one");
        expect(await internalRequest.json()).toMatchObject({ model: "vendor-writer", stream: true });
        expect(response.headers.get("x-vozeb-pro-upstream-url")).toBeNull();
        expect(response.headers.get("cache-control")).toBe("no-store");
        expect(response.headers.get("x-ratelimit-remaining")).toBe("59");
        expect(await response.json()).toMatchObject({ id: "completion-one", model: "writer" });
    });

    it("returns a stable public error and does not expose an internal upstream URL", async () => {
        mocks.proxyPost.mockResolvedValueOnce(
            new Response(JSON.stringify({ error: "该幂等请求已经执行" }), {
                status: 409,
                headers: { "content-type": "application/json", "x-vozeb-pro-upstream-url": "https://internal.invalid" },
            }),
        );
        const response = await POST(
            new Request("http://localhost/v1/chat/completions", {
                method: "POST",
                headers: { authorization: "Bearer sk-legacy", "content-type": "application/json", "idempotency-key": "client-one" },
                body: JSON.stringify({ model: "writer", messages: [{ role: "user", content: "hello" }] }),
            }),
            { params: Promise.resolve({ path: ["chat", "completions"] }) },
        );

        expect(response.status).toBe(409);
        expect(response.headers.get("x-vozeb-pro-upstream-url")).toBeNull();
        expect(await response.json()).toEqual({ error: { message: "该幂等请求已经执行", type: "oceanway_api_error", code: "idempotency_replayed" } });
    });
});
