import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const files = {
    elements: readFileSync(new URL("./components/billing-operation-elements.tsx", import.meta.url), "utf8"),
    operations: readFileSync(new URL("./components/billing-operations.tsx", import.meta.url), "utf8"),
    reconciliation: readFileSync(new URL("./components/billing-reconciliation-import.tsx", import.meta.url), "utf8"),
    coupons: readFileSync(new URL("./components/coupon-template-panel.tsx", import.meta.url), "utf8"),
    promotions: readFileSync(new URL("./components/promotion-campaign-panel.tsx", import.meta.url), "utf8"),
};
const styles = readFileSync(new URL("./admin-billing-page.module.css", import.meta.url), "utf8");

describe("admin billing inner Ocean surface contract", () => {
    it("keeps all inner operations on the shared Ocean adapters", () => {
        expect(files.elements).toContain("OceanGlassCard");
        expect(files.operations).toContain("OceanDataTable");
        expect(files.operations).toContain("OceanDialog");
        expect(files.reconciliation).toContain("OceanDataTable");
        expect(files.reconciliation).toContain("OceanDialog");
        expect(files.coupons).toContain("OceanDialog");
        expect(files.promotions).toContain("OceanDialog");
        expect(files.operations).toContain('rootClassName: "admin-billing-dialog"');
        expect(files.coupons).toContain('rootClassName: "admin-billing-dialog"');
        expect(files.promotions).toContain('rootClassName: "admin-billing-dialog"');
        for (const source of Object.values(files)) expect(source).toContain("data-ocean-billing-surface");
    });

    it("preserves billing APIs and semantic status hooks while removing Ant palette props", () => {
        expect(files.operations).toContain("/api/admin/billing/orders");
        expect(files.operations).toContain("/api/admin/billing/products");
        expect(files.elements).toContain("/api/admin/billing/payment-config");
        expect(files.reconciliation).toContain("/api/admin/billing/reconciliation");
        expect(files.coupons).toContain("createAdminCouponTemplate");
        expect(files.promotions).toContain("createAdminPromotion");
        const combined = Object.values(files).join("\n");
        expect(combined).not.toMatch(/\bcolor\s*=\s*[{\"](?:blue|red|green|gold|orange|default)/);
        expect(combined).toContain("data-ocean-tone");
    });

    it("defines scoped glass, fallback and accessibility modes for inner panels", () => {
        expect(styles).toContain("--ocean-glass-edge");
        expect(styles).toContain("--ocean-glass-control-edge");
        expect(styles).toContain("backdrop-filter: blur(24px)");
        expect(styles).toContain("-webkit-backdrop-filter: blur(24px)");
        expect(styles).toContain("@supports not ((backdrop-filter: blur(1px)))");
        expect(styles).toContain("prefers-reduced-transparency");
        expect(styles).toContain("forced-colors: active");
        expect(styles).toContain('[data-ocean-tone="success"]');
        expect(styles).toContain('[data-ocean-tone="warning"]');
        expect(styles).toContain('[data-ocean-tone="danger"]');
    });
});
