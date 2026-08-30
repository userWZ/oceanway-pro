import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("personal creator page layout", () => {
    it("uses the Ocean Foundation shell while preserving creator actions", async () => {
        const [page, modal] = await Promise.all([readFile(resolve(process.cwd(), "src/app/(user)/me/page.tsx"), "utf8"), readFile(resolve(process.cwd(), "src/app/(user)/me/community-activity-modal.tsx"), "utf8")]);

        expect(page).toContain('data-ocean-page="me"');
        expect(page).toContain("OceanGlassCard");
        expect(page).toContain("OceanContentCard");
        expect(page).toContain("OceanLoadingShell");
        expect(page).toContain("OceanReveal");
        expect(page).toContain("OceanStatusCluster");
        expect(page).toContain("OceanUtilityControl");
        expect(page).toContain("OceanDialog");
        expect(page).toContain("getPublicCreatorPage");
        expect(page).toContain("listCommunityActivity");
        expect(page).toContain("JSON.stringify({ displayName: draftDisplayName.trim(), bio: draftBio.trim() })");
        expect(page).toContain('setActivityView("likes")');
        expect(page).toContain('setActivityView("following")');
        expect(page).toContain('setActivityView("followers")');
        expect(page).toContain("<CommunityActivityModal");
        expect(page).toContain('nextPath="/me"');
        expect(page).not.toContain("OceanAmbientBackground");
        expect(page).not.toContain("WebGL");

        expect(modal).toContain("<Modal");
        expect(modal).toContain("OceanLoadingShell");
        expect(modal).toContain("setPublicCreatorFollow");
        expect(modal).toContain("setPublicUserBlock");
        expect(modal).toContain("setWorkLike");
        expect(modal).toContain("onOpenCreator");
        expect(modal).toContain("onOpenWork");
    });

    it("shows the account id under the nickname", async () => {
        const actions = await readFile(resolve(process.cwd(), "src/components/layout/user-status-actions.tsx"), "utf8");

        expect(actions).toContain("ID：${user.accountId}");
        expect(actions).not.toContain("VOZEB 创作账户");
    });

    it("keeps the glass material resilient across themes and narrow viewports", async () => {
        const css = await readFile(resolve(process.cwd(), "src/app/(user)/me/me-profile-page.module.css"), "utf8");

        expect(css).toContain("--ocean-air-text");
        expect(css).toContain("--ocean-glass-control-edge");
        expect(css).toContain("backdrop-filter");
        expect(css).toContain("@media (max-width: 430px)");
        expect(css).toContain("@media (prefers-reduced-motion: reduce)");
        expect(css).toContain("@media (prefers-reduced-transparency: reduce)");
        expect(css).toContain("forced-colors: active");
        expect(css).not.toContain("text-blue");
        expect(css).not.toContain("#615cff");
    });
});
