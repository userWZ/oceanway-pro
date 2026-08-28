import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("Ocean 404 page contract", () => {
    it("uses the shared glass surface and preserves home/back actions", async () => {
        const source = await readFile(resolve(process.cwd(), "src/app/not-found.tsx"), "utf8");

        expect(source).toContain("OceanGlassCard");
        expect(source).toContain("OceanReveal");
        expect(source).toContain("router.back()");
        expect(source).toContain('href="/"');
        expect(source).not.toContain("bg-stone");
        expect(source).not.toContain("text-stone");
        expect(source).not.toContain("radial-gradient(#e5e7eb");
    });

    it("keeps the page tokenized and accessible in reduced modes", async () => {
        const css = await readFile(resolve(process.cwd(), "src/app/not-found-page.module.css"), "utf8");

        expect(css).toContain("--ocean-air-background");
        expect(css).toContain("--ocean-air-text");
        expect(css).toContain("--ocean-glass-control-edge");
        expect(css).toContain("prefers-reduced-motion: reduce");
        expect(css).toContain("prefers-reduced-transparency: reduce");
        expect(css).toContain("forced-colors: active");
        expect(css).not.toContain("#e5e7eb");
        expect(css).not.toContain("text-stone");
    });
});
