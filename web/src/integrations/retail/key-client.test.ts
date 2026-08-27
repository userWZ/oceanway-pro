import { describe, expect, it, vi } from "vitest";

import { createRetailKeyClient } from "./key-client";
import type { RetailParser, RetailResult } from "./contracts";
import type { RetailRuntimeTransport, RetailTransportRequest } from "@/lib/server/retail-runtime-transport";

const keyPayload = {
    id: "11111111-1111-4111-8111-111111111111",
    name: "脚本",
    prefix: "sk-rt-",
    last_four: "abcd",
    secret_available: true,
    status: "active",
    expires_at: null,
    ip_allowlist: [],
    ip_denylist: [],
    requests_per_minute: null,
    max_concurrency: null,
    last_used_at: null,
    created_at: "2026-08-28T00:00:00Z",
};

function fakeTransport(payload: unknown): { transport: RetailRuntimeTransport; calls: RetailTransportRequest[] } {
    const calls: RetailTransportRequest[] = [];
    const request = vi.fn(async <T>(request: RetailTransportRequest, parse: RetailParser<T>): Promise<RetailResult<T>> => {
        calls.push(request);
        return { ok: true, data: parse(payload), requestId: request.requestId || "ow_test" };
    });
    const transport: RetailRuntimeTransport = {
        request: request as unknown as RetailRuntimeTransport["request"],
    };
    return { transport, calls };
}

describe("Retail key client", () => {
    it("maps list/create/reveal/delete to the public Portal endpoints", async () => {
        const listed = fakeTransport({ data: [keyPayload] });
        const client = createRetailKeyClient(listed.transport);
        const listResult = await client.listKeys({ requestId: "req-list" });
        expect(listResult.ok && listResult.data[0]?.id).toBe("11111111-1111-4111-8111-111111111111");
        expect(listed.calls[0]).toMatchObject({ path: "/portal/v1/keys", method: "GET", requestId: "req-list" });

        const created = fakeTransport({ ...keyPayload, secret: "sk-rt-secret" });
        const createResult = await createRetailKeyClient(created.transport).createKey({ name: "  脚本  " }, { requestId: "req-create", idempotencyKey: "intent-1" });
        expect(createResult.ok && createResult.data.secret).toBe("sk-rt-secret");
        expect(created.calls[0]).toMatchObject({ path: "/portal/v1/keys", method: "POST", requestId: "req-create", idempotencyKey: "intent-1", body: { name: "脚本" } });
        expect(created.calls[0]?.body).not.toHaveProperty("secret");

        const revealed = fakeTransport({ data: { key_id: "11111111-1111-4111-8111-111111111111", secret: "sk-rt-secret" } });
        const revealResult = await createRetailKeyClient(revealed.transport).revealKey("11111111-1111-4111-8111-111111111111", { requestId: "req-secret" });
        expect(revealResult.ok && revealResult.data.secret).toBe("sk-rt-secret");
        expect(revealed.calls[0]).toMatchObject({ path: "/portal/v1/keys/11111111-1111-4111-8111-111111111111/secret", method: "POST" });

        const deleted = fakeTransport(undefined);
        const deleteResult = await createRetailKeyClient(deleted.transport).deleteKey("11111111-1111-4111-8111-111111111111");
        expect(deleteResult).toMatchObject({ ok: true, data: null });
        expect(deleted.calls[0]).toMatchObject({ path: "/portal/v1/keys/11111111-1111-4111-8111-111111111111", method: "DELETE" });
    });

    it("rejects invalid input before making an outbound request", async () => {
        const { transport } = fakeTransport({ data: [] });
        const request = vi.mocked(transport.request);
        const result = await createRetailKeyClient(transport).createKey({ name: "" }, { requestId: "req-invalid" });
        expect(result.ok).toBe(false);
        expect(result).toMatchObject({ failure: { kind: "invalid_request", code: "invalid_key_name" } });
        expect(request).not.toHaveBeenCalled();

        const invalidId = await createRetailKeyClient(transport).revealKey(" ", { requestId: "req-id" });
        expect(invalidId).toMatchObject({ ok: false, failure: { code: "invalid_key_id" }, requestId: "req-id" });

        const invalidExpiry = await createRetailKeyClient(transport).createKey({ name: "脚本", expires_at: "tomorrow" }, { requestId: "req-expiry" });
        expect(invalidExpiry).toMatchObject({ ok: false, failure: { code: "invalid_key_expiry" } });
        const invalidIdempotency = await createRetailKeyClient(transport).createKey({ name: "脚本" }, { requestId: "req-idempotency", idempotencyKey: "short" });
        expect(invalidIdempotency).toMatchObject({ ok: false, failure: { code: "invalid_idempotency_key" } });
    });
});
