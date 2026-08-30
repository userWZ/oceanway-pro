import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ provider: "file", readAuthDb: vi.fn(), ensureSchema: vi.fn(), query: vi.fn() }));

vi.mock("@/lib/auth/store-repository", () => ({ readAuthDb: mocks.readAuthDb }));
vi.mock("@/lib/server/database", () => ({
    getDatabaseProvider: () => mocks.provider,
    ensurePostgresSchema: mocks.ensureSchema,
    postgresQuery: mocks.query,
}));

import { getDeveloperUsageDetail, listDeveloperUsage } from "./developer-usage-service";

const createdAt = "2026-08-29T10:00:00.000Z";

describe("developer usage service", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.provider = "file";
        mocks.readAuthDb.mockResolvedValue({
            pointRecords: [
                pointRecord({ id: "usage-request-one", userId: "user-one", model: "ocean-image", description: "图片生成", amount: -12.5 }),
                pointRecord({ id: "refund-request-one", userId: "user-one", type: "refund", amount: 12.5, sourceRecordId: "usage-request-one" }),
                pointRecord({ id: "usage-request-two", userId: "user-one", model: "ocean-text", description: "文本调用", amount: -2, requestSource: "api", developerApiKeyId: "key-one" }),
                pointRecord({ id: "usage-other-user", userId: "user-two", model: "private", amount: -99 }),
            ],
        });
    });

    it("projects only the current user's append-only consumption and release facts", async () => {
        const report = await listDeveloperUsage("user-one", { limit: 20, offset: 0 });

        expect(report.page).toEqual({ limit: 20, offset: 0, total: 2 });
        expect(report.items).toEqual([
            expect.objectContaining({ request_id: "usage-request-one", status: "released", quantity: "12.5", unit: "POINT", billed_amount: null, capability: "image_generation" }),
            expect.objectContaining({ request_id: "usage-request-two", source: "api", key_id: "key-one", status: "settled", quantity: "2", unit: "POINT", billed_amount: { currency: "POINT", amount: "2" } }),
        ]);
        expect(JSON.stringify(report)).not.toContain("usage-other-user");
    });

    it("keeps detail ownership scoped and supports model/status filters", async () => {
        await expect(getDeveloperUsageDetail("user-two", "usage-request-one")).resolves.toBeNull();
        await expect(getDeveloperUsageDetail("user-one", "usage-request-one")).resolves.toEqual(
            expect.objectContaining({ request_id: "usage-request-one", final_consumption: null, funding: { reserved: [], settled: [], released: [{ source_class: "account_points", unit: "POINT", amount: "12.5" }] } }),
        );
        const report = await listDeveloperUsage("user-one", { model: "ocean-text", status: "settled" });
        expect(report.items.map((item) => item.request_id)).toEqual(["usage-request-two"]);
    });

    it("projects migrated token history without relabeling legacy cost as points", async () => {
        mocks.provider = "postgres";
        mocks.query
            .mockResolvedValueOnce({ rows: [{ relation_name: "vozeb_pro_legacy_sub2api_usage_logs" }] })
            .mockResolvedValueOnce({
                rows: [
                    {
                        request_id: "legacy-sub2api-usage-88",
                        external_request_id: "old-request",
                        model: "legacy-model",
                        capability: "responses",
                        source: "api",
                        status: "settled",
                        key_id: "migrated-key",
                        key_name: "旧 Key",
                        quantity: "120",
                        unit: "TOKEN",
                        billing_currency: "LEGACY_CREDIT",
                        billing_amount: "0.1250000000",
                        occurred_at: createdAt,
                        input_tokens: "100",
                        output_tokens: "20",
                        cache_creation_tokens: "0",
                        cache_read_tokens: "0",
                    },
                ],
            })
            .mockResolvedValueOnce({ rows: [{ total: 1, from_at: createdAt, to_at: createdAt }] })
            .mockResolvedValueOnce({ rows: [{ currency: "LEGACY_CREDIT", amount: "0.1250000000" }] });

        const report = await listDeveloperUsage("sub2api-user-1");

        expect(report.items[0]).toEqual(
            expect.objectContaining({
                request_id: "legacy-sub2api-usage-88",
                quantity: "120",
                unit: "TOKEN",
                billed_amount: { currency: "LEGACY_CREDIT", amount: "0.1250000000" },
                meter_items: [expect.objectContaining({ meter: "输入 Token", quantity: "100" }), expect.objectContaining({ meter: "输出 Token", quantity: "20" })],
            }),
        );
    });
});

function pointRecord(overrides: Record<string, unknown>) {
    return {
        id: "usage-request",
        userId: "user-one",
        type: "consume",
        amount: -1,
        balanceAfter: 10,
        permanentAmount: -1,
        dailyAmount: 0,
        permanentBalanceAfter: 10,
        dailyBalanceAfter: 0,
        description: "模型调用",
        createdAt,
        ...overrides,
    };
}
