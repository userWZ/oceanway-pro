import { describe, expect, it } from "vitest";

import { parseRetailApiKey, parseRetailModelPage, parseRetailUsageDetail, parseRetailUsageReport, RetailContractError } from "./contracts";

const key = {
    id: "11111111-1111-4111-8111-111111111111",
    name: "本地脚本",
    prefix: "sk-rt-",
    last_four: "9xYz",
    secret_available: true,
    status: "active",
    expires_at: null,
    ip_allowlist: [],
    ip_denylist: [],
    quota_used: "1.25000000",
    quota_reserved: "0.00000000",
    requests_per_minute: null,
    max_concurrency: 4,
    last_used_at: null,
    created_at: "2026-08-28T00:00:00Z",
    secret: "sk-rt-should-not-enter-list",
};

const model = {
    id: "model-1",
    public_name: "ocean-text",
    display_name: "Ocean Text",
    provider_family: "Ocean",
    capabilities: ["chat"],
    status: "available",
    parameter_schema: { temperature: { type: "number" } },
    price_version_id: "22222222-2222-4222-8222-222222222222",
    pricing_summary: "按量计费",
    input_price: "0.00100000",
};

const usageItem = {
    request_id: "req-000001",
    model: "ocean-text",
    capability: "chat",
    status: "settled",
    key_id: null,
    key_name: "本地脚本",
    quantity: "12.50000000",
    unit: "TOKEN",
    retail_cost: { currency: "USD_CREDIT", amount: "0.01250000" },
    meter_items: [{ meter: "input_token", unit: "TOKEN", quantity: "12.50000000", unit_price: "0.00100000", amount: "0.01250000" }],
    funding_sources: [{ source_class: "subscription_points", unit: "CREDIT_USD", amount: "0.01250000" }],
    occurred_at: "2026-08-28T00:00:00Z",
};

describe("Retail public contracts", () => {
    it("parses a masked key and never copies a secret into ordinary metadata", () => {
        const parsed = parseRetailApiKey(key);
        expect(parsed.last_four).toBe("9xYz");
        expect(parsed.quota_used).toBe("1.25000000");
        expect(parsed).not.toHaveProperty("secret");
    });

    it("rejects non-decimal numeric billing values instead of coercing them", () => {
        expect(() => parseRetailApiKey({ ...key, quota_used: 1.25 })).toThrow(RetailContractError);
        expect(() => parseRetailUsageReport({ from: "a", to: "b", total_retail_cost: { currency: "USD", amount: 1.2 }, aggregates: [], items: [], page: { limit: 10, offset: 0 } })).toThrow(RetailContractError);
    });

    it("parses only available public models and preserves the parameter schema", () => {
        const page = parseRetailModelPage({ data: [model], page: { limit: 20, offset: 0, total: 1 } });
        expect(page.data[0]?.capabilities).toEqual(["chat"]);
        expect(page.data[0]?.parameter_schema).toEqual(model.parameter_schema);
        expect(() => parseRetailModelPage({ data: [{ ...model, status: "disabled" }], page: { limit: 1, offset: 0 } })).toThrow(RetailContractError);
        expect(() => parseRetailModelPage({ data: [model] })).toThrow(RetailContractError);
    });

    it("parses usage lifecycle and keeps all quantities as strings", () => {
        const report = parseRetailUsageReport({
            from: "2026-08-28T00:00:00Z",
            to: "2026-08-29T00:00:00Z",
            total_retail_cost: { currency: "USD_CREDIT", amount: "0.01250000" },
            aggregates: [{ period_start: "2026-08-28T00:00:00Z", model: "ocean-text", capability: "chat", request_count: 1, retail_cost: { currency: "USD_CREDIT", amount: "0.01250000" } }],
            items: [usageItem],
            page: { limit: 20, offset: 0 },
        });
        expect(report.items[0]?.quantity).toBe("12.50000000");

        const detail = parseRetailUsageDetail({
            request_id: usageItem.request_id,
            model: usageItem.model,
            capability: usageItem.capability,
            source: "api",
            status: usageItem.status,
            key_name: usageItem.key_name,
            occurred_at: usageItem.occurred_at,
            lifecycle: { created_at: usageItem.occurred_at, reserved_at: null, dispatched_at: usageItem.occurred_at, completed_at: usageItem.occurred_at },
            requested_usage: { quantity: "12.50000000", unit: "TOKEN" },
            actual_usage: null,
            meter_items: usageItem.meter_items,
            funding: { reserved: [], settled: usageItem.funding_sources, released: [] },
            final_consumption: null,
            reconciliation: { state: "none" },
        });
        expect(detail.lifecycle.dispatched_at).toBe(usageItem.occurred_at);
        expect(detail.requested_usage?.quantity).toBe("12.50000000");
        expect(() => parseRetailUsageDetail({ ...detail, reconciliation: undefined })).toThrow(RetailContractError);
    });
});
