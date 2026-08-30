import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const pages = ["announcements/page.tsx", "open-source/page.tsx", "privacy/page.tsx", "terms/page.tsx"] as const;

describe("public information Ocean foundation layout", () => {
    it("uses one tokenized glass shell per public information page", async () => {
        const sources = await Promise.all(pages.map((page) => readFile(resolve(process.cwd(), "src/app", page), "utf8")));

        for (const source of sources) {
            expect(source).toContain("OceanGlassCard");
            expect(source).toContain("OceanReveal");
            expect(source).toContain("OceanStatusCluster");
            expect(source).toContain("app-scroll-page");
            expect(source).toContain("data-ocean-page");
            expect(source).not.toMatch(/text-(blue|cyan|sky|emerald)-\d/);
            expect(source).not.toContain("bg-[#");
        }
    });

    it("keeps the shared neutral responsive material rules", async () => {
        const styles = await readFile(resolve(process.cwd(), "src/app/public-info-page.module.css"), "utf8");

        expect(styles).toContain("--ocean-air-background");
        expect(styles).toContain("--ocean-air-text");
        expect(styles).toContain("backdrop");
        expect(styles).toContain("@media (max-width: 760px)");
        expect(styles).toContain("prefers-reduced-motion");
        expect(styles).not.toMatch(/#[0-9a-f]{3,8}/i);
        expect(styles).not.toContain("rgba(");
    });
});
