import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("public work share layout", () => {
    it("keeps media navigation, the main preview, public prompt and remix actions separate", async () => {
        const [page, styles, mediaBrowser, promptActions, governanceActions, communityActions, likeButton] = await Promise.all([
            readFile(resolve(process.cwd(), "src/app/share/[slug]/page.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/app/share/[slug]/share-page.module.css"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/works/public-work-media-browser.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/app/share/[slug]/work-prompt-actions.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/app/share/[slug]/work-governance-actions.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/works/public-work-community-actions.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/works/public-work-like-button.tsx"), "utf8"),
        ]);

        expect(page).toContain("OceanGlassCard");
        expect(page).toContain("OceanReveal");
        expect(page).toContain("OceanStatusCluster");
        expect(page).toContain('data-ocean-page="share"');
        expect(page).toContain('data-ocean-share-state="ready"');
        expect(page).toContain('data-ocean-share-state="unavailable"');
        expect(page).toContain("<PublicWorkMediaBrowser");
        expect(page).toContain("<PublicWorkCommunityActions");
        expect(page).toContain("work.publicPrompt");
        expect(page).toContain("<WorkPromptActions");
        expect(page).not.toContain("Bookmark");
        expect(page).not.toContain("MessageCircle");
        expect(page).not.toContain("WorkCommunitySection");
        expect(mediaBrowser).toContain('aria-label="作品媒体"');
        expect(mediaBrowser).toContain("aria-pressed={asset.id === active.id}");
        expect(promptActions).toContain("复制提示词");
        expect(promptActions).toContain("做同款");
        expect(governanceActions).toContain("分享链接已复制");
        expect(governanceActions).toContain("做同款");
        expect(communityActions).toContain("PublicWorkLikeButton");
        expect(communityActions).toContain("setWorkAuthorFollow");
        expect(communityActions).not.toContain("setWorkFavorite");
        expect(communityActions).not.toContain("listWorkComments");
        expect(likeButton).toContain("setWorkLike(slug, !summary.liked)");
        expect(likeButton).toContain("aria-pressed={summary?.liked || false}");
        expect(likeButton).toContain('result.active ? "已点赞" : "已取消点赞"');
        expect(styles).toContain("--ocean-air-background");
        expect(styles).toContain("backdrop-filter: blur(24px)");
        expect(styles).toContain("@media (max-width: 640px)");
        expect(styles).toContain("prefers-reduced-motion");
        expect(styles).toContain("prefers-reduced-transparency");
        expect(styles).toContain("forced-colors");
        expect(styles).not.toMatch(/#[0-9a-f]{3,8}/i);
        expect(styles).not.toContain("text-blue");
    });
});
