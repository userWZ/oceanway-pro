import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("drama list Ocean Foundation contract", () => {
    it("uses shared Ocean surfaces while keeping the drama store and route boundaries", async () => {
        const [page, card] = await Promise.all([readFile(resolve(process.cwd(), "src/app/(user)/drama/page.tsx"), "utf8"), readFile(resolve(process.cwd(), "src/app/(user)/drama/components/drama-project-card.tsx"), "utf8")]);

        expect(page).toContain('data-ocean-page="drama-list"');
        expect(page).toContain("OceanGlassCard");
        expect(page).toContain("OceanContentCard");
        expect(page).toContain("OceanLoadingShell");
        expect(page).toContain("OceanReveal");
        expect(page).toContain("OceanStatusCluster");
        expect(page).toContain("OceanDialog");
        expect(page).toContain("hydrate");
        expect(page).toContain("loadMore");
        expect(page).toContain("createProject");
        expect(page).toContain("normalizeDramaImageSize");
        expect(page).not.toContain("OceanAmbientBackground");
        expect(page).not.toContain("CompactEmptyState");
        expect(page).not.toContain("bg-background");

        expect(card).toContain("OceanGlassCard");
        expect(card).toContain("OceanUtilityControl");
        expect(card).toContain("href={`/drama/${project.id}`}");
        expect(card).toContain("sourceType=drama");
        expect(card).toContain('aria-label="删除项目"');
        expect(card).toContain("event.stopPropagation()");
    });

    it("keeps the list material neutral and adaptive", async () => {
        const css = await readFile(resolve(process.cwd(), "src/app/(user)/drama/drama-list.module.css"), "utf8");

        expect(css).toContain("--ocean-air-text");
        expect(css).toContain("--ocean-glass-control-edge");
        expect(css).toContain("@media (max-width: 640px)");
        expect(css).toContain("@media (prefers-reduced-motion: reduce)");
        expect(css).toContain("@media (prefers-reduced-transparency: reduce)");
        expect(css).toContain("@media (forced-colors: active)");
        expect(css).not.toContain("text-blue");
        expect(css).not.toContain("#615cff");
    });
});
