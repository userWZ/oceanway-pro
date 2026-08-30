import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const listSource = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");
const detailSource = readFileSync(new URL("./[requestId]/page.tsx", import.meta.url), "utf8");

describe("usage pages Ocean Foundation contract", () => {
    it("keeps the typed usage query and detail boundaries", () => {
        expect(listSource).toContain("listDeveloperUsage(filters, signal)");
        expect(listSource).toContain('sort: "occurred_at_desc"');
        expect(detailSource).toContain("getDeveloperUsageDetail(requestId, signal)");
        expect(detailSource).toContain("仅当前账号可见");
        expect(detailSource).not.toContain("重试请求");
        expect(detailSource).not.toContain("refundDeveloperUsage");
        expect(listSource).not.toContain("@/services/api/retail");
        expect(detailSource).not.toContain("@/services/api/retail");
    });

    it("uses shared Ocean surfaces and preserves accounting states", () => {
        for (const source of [listSource, detailSource]) {
            expect(source).toContain("OceanGlassCard");
            expect(source).toContain("OceanReveal");
            expect(source).toContain("OceanStatusCluster");
            expect(source).toContain('role="alert"');
            expect(source).toContain("motion-safe:animate-pulse");
        }
        expect(listSource).toContain("OceanGlassSurface");
        expect(listSource).toContain("OceanFilterBar");
        expect(detailSource).toContain("reconciliation_required");
        expect(detailSource).toContain("正在核对");
        expect(detailSource).toContain("requested_usage");
        expect(detailSource).toContain("actual_usage");
        expect(detailSource).toContain("fundingSourceLabel");
        expect(detailSource).not.toContain("formatUnitAmount(item.amount, item.unit)");
    });

    it("keeps narrow viewport and public-unit/Decimal presentation explicit", () => {
        expect(listSource).toContain("min-w-0");
        expect(listSource).toContain("overflow-x-auto");
        expect(listSource).toContain("Decimal 字符串原样展示");
        expect(detailSource).toContain("formatFinalConsumption");
        expect(detailSource).toContain("已释放 · 未形成最终消费");
        expect(detailSource).toContain("积分");
        expect(detailSource).toContain("不会触发重试或扣费");
    });
});
