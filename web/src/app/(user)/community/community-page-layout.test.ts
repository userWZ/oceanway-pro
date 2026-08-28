import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("community page Ocean Foundation contract", () => {
    it("keeps GalleryView as the behavior owner and adds a local Ocean shell", async () => {
        const source = await readFile(resolve(process.cwd(), "src/app/(user)/community/page.tsx"), "utf8");

        expect(source).toContain('data-ocean-page="community"');
        expect(source).toContain("OceanGlassCard");
        expect(source).toContain("OceanReveal");
        expect(source).toContain("OceanStatusCluster");
        expect(source).toContain('basePath="/community" embedded');
        expect(source).toContain("loadGallery");
        expect(source).toContain("parseGalleryFilters");
        expect(source).toContain("gallery.error");
        expect(source).not.toContain("OceanAmbientBackground");
        expect(source).not.toContain("OceanWorkGallery");
    });

    it("uses semantic material tokens and preserves narrow-screen fallbacks", async () => {
        const css = await readFile(resolve(process.cwd(), "src/app/(user)/community/community-page.module.css"), "utf8");

        expect(css).toContain("--ocean-air-text");
        expect(css).toContain("--ocean-glass-control-edge");
        expect(css).toContain("@media (max-width: 760px)");
        expect(css).toContain("@media (prefers-reduced-motion: reduce)");
        expect(css).toContain("@media (prefers-reduced-transparency: reduce)");
        expect(css).toContain("@media (forced-colors: active)");
        expect(css).not.toContain("text-blue");
        expect(css).not.toContain("#615cff");
    });
});
