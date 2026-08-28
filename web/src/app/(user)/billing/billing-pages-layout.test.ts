import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const checkoutPath = resolve(process.cwd(), "src/app/(user)/billing/checkout/checkout-client.tsx");
const resultPath = resolve(process.cwd(), "src/app/(user)/billing/billing-result-page.tsx");
const checkoutStylePath = resolve(process.cwd(), "src/app/(user)/billing/checkout/checkout-page.module.css");
const resultStylePath = resolve(process.cwd(), "src/app/(user)/billing/billing-result-page.module.css");

describe("billing Ocean Foundation page contract", () => {
    it("keeps checkout data and payment actions while using the shared glass primitives", async () => {
        const source = await readFile(checkoutPath, "utf8");
        const style = await readFile(checkoutStylePath, "utf8");

        expect(source).toContain("listBillingProducts");
        expect(source).toContain("listBillingCoupons({ productId, quantity, pageSize: 50, includeTemplates: false })");
        expect(source).toContain("quoteBillingOrder({ productId: product.id, quantity, userCouponId: selectedCouponId || undefined })");
        expect(source).toContain("createBillingOrder({ productId: product.id, provider, quantity, userCouponId: selectedCouponId || undefined })");
        expect(source).toContain("createPaymentCheckout(order.order.id, { provider })");
        expect(source).toContain("openPaymentCheckoutWindow(checkout)");
        expect(source).toContain('data-ocean-checkout-state={checkout ? "checkout-created" : submitting ? "submitting" : quoteError ? "quote-error" : quoteLoading ? "quote-loading" : "ready"}');
        expect(source).toContain('data-ocean-payment-kind={checkout?.kind ?? "selection"}');
        expect(source).toContain('title={product.productKind === "points" ? "充值积分" : "创作积分"}');
        expect(source).toContain("权益周期");
        expect(source).toContain("OceanGlassCard");
        expect(source).toContain("OceanContentCard");
        expect(source).toContain("OceanStatusCluster");
        expect(source).toContain("OceanLoadingShell");
        expect(source).toContain("OceanUtilityControl");
        expect(source).toContain('data-ocean-page="billing-checkout"');
        expect(style).toContain("prefers-reduced-transparency");
        expect(style).toContain("forced-colors: active");
        expect(style).not.toMatch(/text-(?:blue|sky)-/);
        expect(style).not.toContain("bg-stone");
    });

    it("keeps realtime success, cancel and manual order checks while exposing all result states", async () => {
        const source = await readFile(resultPath, "utf8");
        const style = await readFile(resultStylePath, "utf8");

        expect(source).toContain("subscribeBillingOrder");
        expect(source).toContain("cancelBillingOrder(orderId)");
        expect(source).toContain("getBillingOrder(orderId)");
        expect(source).toContain("refreshUser");
        for (const status of ["paid", "closed", "canceled", "refunding", "refunded", "pending"]) {
            expect(source).toContain(status);
        }
        expect(source).toContain("OceanGlassCard");
        expect(source).toContain("OceanContentCard");
        expect(source).toContain("OceanStatusCluster");
        expect(source).toContain("OceanLoadingShell");
        expect(source).toContain('data-ocean-page="billing-result"');
        expect(style).toContain("prefers-reduced-motion");
        expect(style).toContain("prefers-reduced-transparency");
        expect(style).toContain("forced-colors: active");
        expect(style).not.toMatch(/text-(?:blue|sky)-/);
    });
});
