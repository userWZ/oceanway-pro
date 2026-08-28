import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("profile account inner Ocean Foundation contract", () => {
    it("keeps security and account panels on the shared glass material", async () => {
        const root = resolve(process.cwd(), "src/app/(user)/profile");
        const [deletion, mfa, login, coupons, referrals, css] = await Promise.all([
            readFile(resolve(root, "account-deletion-panel.tsx"), "utf8"),
            readFile(resolve(root, "admin-mfa-panel.tsx"), "utf8"),
            readFile(resolve(root, "login-security-panel.tsx"), "utf8"),
            readFile(resolve(root, "profile-coupon-wallet.tsx"), "utf8"),
            readFile(resolve(root, "profile-referral-center.tsx"), "utf8"),
            readFile(resolve(root, "profile-page.module.css"), "utf8"),
        ]);

        expect(deletion).toContain('data-profile-inner="account-deletion"');
        expect(deletion).toContain("innerNotice");
        expect(mfa).toContain('data-profile-inner="admin-mfa"');
        expect(mfa).toContain("innerCode");
        expect(login).toContain('data-profile-inner="login-security"');
        expect(login).toContain("innerList");
        expect(coupons).toContain('data-profile-inner="coupon-wallet"');
        expect(coupons).toContain("couponClaimCard");
        expect(referrals).toContain("referralSummary");
        expect(referrals).toContain("referralList");

        for (const token of ["--ocean-air-text", "--ocean-air-text-muted", "--ocean-glass-control-edge", "--ocean-glass-blur", "backdrop-filter", "forced-colors: active"]) {
            expect(css).toContain(token);
        }
        for (const source of [deletion, mfa, login, coupons, referrals]) {
            expect(source).not.toMatch(/text-(stone|blue)-/);
        }
    });
});
