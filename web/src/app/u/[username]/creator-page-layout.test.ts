import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("public creator page Ocean Foundation contract", () => {
    it("keeps the SSR profile boundary and adds a local Ocean shell", async () => {
        const [page, view, profile, preview] = await Promise.all([
            readFile(resolve(process.cwd(), "src/app/u/[username]/page.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/app/u/[username]/public-creator-view.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/works/public-creator-profile.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/works/public-work-preview-modal.tsx"), "utf8"),
        ]);

        expect(page).toContain('data-ocean-page="creator"');
        expect(page).toContain("generateMetadata");
        expect(page).toContain("loadCreatorProfile");
        expect(page).toContain('loadCreatorPage(username, viewer?.id || "")');
        expect(page).toContain("notFound()");
        expect(page).toContain("OceanGlassCard");
        expect(page).toContain("OceanReveal");
        expect(page).not.toContain("AppWorkspaceShell");
        expect(page).not.toContain("OceanAmbientBackground");
        expect(page).not.toContain("<canvas");
        expect(page).not.toContain("bg-background");
        expect(page).not.toContain("text-blue");

        expect(view).toContain("<PublicCreatorProfile");
        expect(view).toContain("<PublicWorkPreviewModal");
        expect(view).toContain("OceanContentCard");
        expect(view).toContain("OceanGlassCard");
        expect(view).toContain("OceanStatusCluster");
        expect(view).toContain("OceanReveal");
        expect(view).toContain("profilePath");
        expect(view).not.toContain("OceanAmbientBackground");
        expect(view).not.toContain("<canvas");

        expect(profile).toContain("setPublicCreatorFollow");
        expect(profile).toContain("getPublicCreatorPage");
        expect(profile).toContain("onOpenWork");
        expect(profile).toContain("加载更多");
        expect(preview).toContain("onOpenCreator");
    });

    it("keeps the creator surface neutral, responsive and degradable", async () => {
        const css = await readFile(resolve(process.cwd(), "src/app/u/[username]/creator-page.module.css"), "utf8");

        expect(css).toContain("--ocean-air-text");
        expect(css).toContain("--ocean-glass-control-edge");
        expect(css).toContain("backdrop-filter");
        expect(css).toContain("@media (max-width: 640px)");
        expect(css).toContain("@media (max-width: 420px)");
        expect(css).toContain("@media (prefers-reduced-motion: reduce)");
        expect(css).toContain("@media (prefers-reduced-transparency: reduce)");
        expect(css).toContain("@media (forced-colors: active)");
        expect(css).not.toContain("text-blue");
        expect(css).not.toContain("#615cff");
        expect(css).not.toContain("rgba(");
    });
});
