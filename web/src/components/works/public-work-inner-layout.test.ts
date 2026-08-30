import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("public work inner Ocean surfaces", () => {
    it("keeps public media cards and dialogs on the shared glass contract", async () => {
        const [card, browser, preview, creator, actions, styles] = await Promise.all([
            readFile(resolve(process.cwd(), "src/components/works/public-work-gallery-card.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/works/public-work-media-browser.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/works/public-work-preview-modal.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/works/public-creator-modal.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/works/public-work-community-actions.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/works/public-work-surfaces.module.css"), "utf8"),
        ]);

        expect(card).toContain("data-ocean-public-work-card");
        expect(card).toContain("styles.galleryCard");
        expect(card).toContain("styles.mediaBadge");
        expect(card).not.toContain("bg-black/");
        expect(browser).toContain('data-active={asset.id === active.id ? "true" : "false"}');
        expect(browser).toContain("styles.mediaFrame");
        expect(browser).toContain("styles.thumbnailBadge");
        expect(browser).not.toContain("bg-black/");
        expect(preview).toContain("styles.previewDialog");
        expect(preview).toContain("styles.previewDialogRoot");
        expect(preview).toContain("data-ocean-public-work-preview");
        expect(preview).toContain("styles.previewMediaPane");
        expect(creator).toContain("styles.creatorDialog");
        expect(creator).toContain("data-ocean-public-creator");
        expect(actions).toContain("styles.communityActions");
        expect(styles).toContain("--ocean-glass-blur");
        expect(styles).toContain("backdrop-filter");
        expect(styles).toContain("prefers-reduced-transparency: reduce");
        expect(styles).toContain("prefers-reduced-motion: reduce");
        expect(styles).toContain("forced-colors: active");
        expect(styles).not.toMatch(/#[0-9a-f]{3,8}/i);
        expect(styles).not.toContain("text-blue");
        expect(styles).not.toContain(".cardTitle::before");
    });

    it("keeps community activity rows compact and neutral", async () => {
        const [modal, styles] = await Promise.all([readFile(resolve(process.cwd(), "src/app/(user)/me/community-activity-modal.tsx"), "utf8"), readFile(resolve(process.cwd(), "src/app/(user)/me/me-profile-page.module.css"), "utf8")]);

        expect(modal).toContain("styles.activityRow");
        expect(modal).toContain("styles.activityIdentity");
        expect(modal).toContain("styles.activityMedia");
        expect(modal).toContain("styles.activityActions");
        expect(styles).toContain(".activityDialog :global(.ant-modal-container)");
        expect(styles).toContain("--ocean-glass-edge");
        expect(styles).toContain("backdrop-filter");
        expect(styles).toContain("prefers-reduced-transparency: reduce");
        expect(styles).toContain("forced-colors: active");
        expect(styles).not.toContain("text-blue");
        expect(styles).not.toContain("#615cff");
    });
});
