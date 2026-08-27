import { describe, expect, it, vi } from "vitest";

import { createRetailUsageClient } from "./usage-client";
import type { RetailParser, RetailResult } from "./contracts";
import type { RetailRuntimeTransport, RetailTransportRequest } from "@/lib/server/retail-runtime-transport";

const report = {
    from: "2026-08-28T00:00:00Z",
    to: "2026-08-29T00:00:00Z",
    total_retail_cost: { currency: "USD_CREDIT", amount: "0.01000000" },
    aggregates: [],
    items: [],
    page: { limit: 20, offset: 0 },
};

const detail = {
    request_id: "req-000001",
    model: "ocean-text",
    capability: "chat",
    source: "api",
    status: "settled",
    key_name: "脚本",
    occurred_at: "2026-08-28T00:00:00Z",
    lifecycle: { created_at: "2026-08-28T00:00:00Z", reserved_at: null, dispatched_at: null, completed_at: "2026-08-28T00:00:01Z" },
    requested_usage: null,
    actual_usage: null,
    meter_items: [],
    funding: { reserved: [], settled: [], released: [] },
    final_consumption: null,
    reconciliation: { state: "none" },
};

describe("Retail usage client", () => {
    it("passes the public filters and parses report/detail independently", async () => {
        const calls: RetailTransportRequest[] = [];
        const request = vi.fn(async <T>(request: RetailTransportRequest, parse: RetailParser<T>): Promise<RetailResult<T>> => {
            calls.push(request);
            const payload = request.path.includes("/req-") ? detail : report;
            return { ok: true, data: parse(payload), requestId: "ow-usage" };
        });
        const transport: RetailRuntimeTransport = {
            request: request as unknown as RetailRuntimeTransport["request"],
        };
        const client = createRetailUsageClient(transport);
        const listed = await client.listUsage({ model: "ocean-text", status: "settled", source: "api", q: "req", limit: 10, offset: 20 }, { requestId: "req-list" });
        expect(listed.ok && listed.data.total_retail_cost.amount).toBe("0.01000000");
        expect(calls[0]?.path).toBe("/portal/v1/usage?model=ocean-text&q=req&source=api&status=settled&limit=10&offset=20");

        const item = await client.getUsageDetail("req-000001", { requestId: "req-detail" });
        expect(item.ok && item.data.request_id).toBe("req-000001");
        expect(calls[1]).toMatchObject({ path: "/portal/v1/usage/req-000001", requestId: "req-detail" });
    });

    it("rejects malformed request IDs and invalid filters locally", async () => {
        const request = vi.fn();
        const transport: RetailRuntimeTransport = { request: request as unknown as RetailRuntimeTransport["request"] };
        const client = createRetailUsageClient(transport);
        expect(await client.getUsageDetail("short", { requestId: "req-short" })).toMatchObject({ ok: false, failure: { code: "invalid_request_id" } });
        expect(await client.listUsage({ limit: 101 })).toMatchObject({ ok: false, failure: { code: "invalid_usage_query" } });
        expect(request).not.toHaveBeenCalled();
    });

    it("rejects malformed date, key, and overlong text filters before transport", async () => {
        const request = vi.fn();
        const transport: RetailRuntimeTransport = { request: request as unknown as RetailRuntimeTransport["request"] };
        const client = createRetailUsageClient(transport);

        await expect(client.listUsage({ from: "yesterday" })).resolves.toMatchObject({ ok: false, failure: { code: "invalid_usage_query" } });
        await expect(client.listUsage({ key_id: "not-a-uuid" })).resolves.toMatchObject({ ok: false, failure: { code: "invalid_usage_query" } });
        await expect(client.listUsage({ q: "x".repeat(161) })).resolves.toMatchObject({ ok: false, failure: { code: "invalid_usage_query" } });
        expect(request).not.toHaveBeenCalled();
    });

    it("matches the Portal usage window bounds", async () => {
        const request = vi.fn();
        const transport: RetailRuntimeTransport = { request: request as unknown as RetailRuntimeTransport["request"] };
        const client = createRetailUsageClient(transport);
        const now = Date.now();
        const iso = (offset: number) => new Date(now + offset).toISOString();

        await expect(client.listUsage({ from: iso(-367 * 24 * 60 * 60 * 1000), to: iso(0) })).resolves.toMatchObject({ ok: false, failure: { code: "invalid_usage_query" } });
        await expect(client.listUsage({ from: iso(-60_000), to: iso(-61_000) })).resolves.toMatchObject({ ok: false, failure: { code: "invalid_usage_query" } });
        await expect(client.listUsage({ from: iso(-60_000), to: iso(6 * 60 * 1000) })).resolves.toMatchObject({ ok: false, failure: { code: "invalid_usage_query" } });
        expect(request).not.toHaveBeenCalled();
    });
});
