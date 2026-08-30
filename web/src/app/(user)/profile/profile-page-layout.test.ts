import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("profile page Ocean Foundation contract", () => {
    it("uses the shared surfaces while keeping profile data and action boundaries", async () => {
        const [page, elements] = await Promise.all([readFile(resolve(process.cwd(), "src/app/(user)/profile/page.tsx"), "utf8"), readFile(resolve(process.cwd(), "src/app/(user)/profile/profile-elements.tsx"), "utf8")]);

        expect(page).toContain('data-ocean-page="profile"');
        expect(page).toContain("OceanGlassCard");
        expect(page).toContain("OceanReveal");
        expect(page).toContain("OceanStatusCluster");
        expect(page).toContain("useProfileData");
        expect(page).toContain("parseProfileSection");
        expect(page).toContain('router.replace(key === "overview" ? "/profile"');
        expect(page).toContain("downloadUserDataExport");
        expect(page).toContain("resetClientSessionState");
        expect(page).toContain("AccountDeletionPanel");
        expect(page).toContain("AdminMfaPanel");
        expect(page).toContain("LoginSecurityPanel");
        expect(page).toContain("CouponWalletSection");
        expect(page).toContain("ProfileReferralCenter");
        expect(page).not.toContain("OceanAmbientBackground");
        expect(page).not.toContain("WebGL");

        expect(elements).toContain("OceanContentCard");
        expect(elements).toContain("OceanGlassCard");
        expect(elements).toContain("OceanLoadingShell");
        expect(elements).toContain("OceanUtilityControl");
        expect(elements).toContain("profile-ocean-primary-button");
        expect(elements).toContain("profile-ocean-secondary-button");
        expect(elements).toContain("profile-ocean-danger-button");
        expect(elements).toContain("BillingPlanGrid");
        expect(elements).toContain("ProfileAvatarUploader");
    });

    it("keeps the material neutral, resilient and responsive", async () => {
        const css = await readFile(resolve(process.cwd(), "src/app/(user)/profile/profile-page.module.css"), "utf8");

        expect(css).toContain("--ocean-air-text");
        expect(css).toContain("--ocean-glass-control-edge");
        expect(css).toContain("backdrop-filter");
        expect(css).toContain("@media (max-width: 640px)");
        expect(css).toContain("@media (prefers-reduced-motion: reduce)");
        expect(css).toContain("@media (prefers-reduced-transparency: reduce)");
        expect(css).toContain("forced-colors: active");
        expect(css).not.toContain("text-blue");
        expect(css).not.toContain("#615cff");
    });
});
