import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");
const styles = readFileSync(new URL("./admin-billing-page.module.css", import.meta.url), "utf8");

describe("admin billing Ocean page contract", () => {
    it("preserves billing auth, tab resolution and payment summary semantics", () => {
        expect(source).toContain("getAuthenticatedPageAccess");
        expect(source).toContain("resolveAdminBillingTab");
        expect(source).toContain("getPaymentConfigSummary");
        expect(source).toContain("BillingOperations initialTab={initialTab}");
        expect(source).toContain('redirect("/login?next=/admin/billing")');
    });

    it("uses one Ocean shell without introducing a background renderer", () => {
        expect(source).toContain('data-ocean-page="admin-billing"');
        expect(source).toContain("OceanGlassCard");
        expect(source).toContain("OceanReveal");
        expect(source).toContain("OceanStatusCluster");
        expect(source).not.toContain("canvas");
        expect(source).not.toContain("OceanAmbientBackground");
        expect(styles).toContain("backdrop-filter");
        expect(styles).toContain("prefers-reduced-motion");
        expect(styles).toContain("prefers-reduced-transparency");
        expect(styles).toContain("forced-colors");
    });

    it("keeps mobile surfaces contained and neutralizes legacy palette copy", () => {
        expect(styles).toContain("@media (max-width: 640px)");
        expect(styles).toContain("overflow");
        expect(styles).toContain("text-blue-600");
        expect(styles).toContain("--admin-text");
        expect(styles).toContain("--admin-bg: var(--ocean-air-background)");
        expect(styles).not.toContain("--ocean-air-bg)");
        expect(styles).not.toMatch(/#[0-9a-fA-F]{3,8}/);
        expect(styles).not.toMatch(/rgba?\(/);
    });
});
