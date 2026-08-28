import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("my prompts Ocean Foundation contract", () => {
    it("keeps the existing personal prompt actions and form semantics", async () => {
        const source = await readFile(resolve(process.cwd(), "src/components/my-prompts/my-prompts-page.tsx"), "utf8");

        expect(source).toContain('data-ocean-page="my-prompts"');
        expect(source).toContain("listMyPrompts");
        expect(source).toContain("createMyPrompt");
        expect(source).toContain("deleteMyPrompt");
        expect(source).toContain("savePromptAsset");
        expect(source).toContain("copyText");
        expect(source).toContain("OceanGlassCard");
        expect(source).toContain("OceanDialog");
        expect(source).toContain("OceanLoadingShell");
        expect(source).toContain("OceanReveal");
        expect(source).toContain("OceanStatusCluster");
        expect(source).toContain("OceanUtilityControl");
        expect(source).toContain("Popconfirm");
        expect(source).toContain("Table");
        expect(source).not.toContain("OceanAmbientBackground");
        expect(source).not.toContain("bg-background");
        expect(source).not.toContain("text-blue");
    });

    it("keeps the personal prompt page styles neutral, responsive and degradable", async () => {
        const css = await readFile(resolve(process.cwd(), "src/app/(user)/my-prompts/my-prompts-page.module.css"), "utf8");

        expect(css).toContain("--ocean-air-text");
        expect(css).toContain("--ocean-glass-divider");
        expect(css).toContain("@media (max-width: 760px)");
        expect(css).toContain("@media (prefers-reduced-motion: reduce)");
        expect(css).toContain("@media (prefers-reduced-transparency: reduce)");
        expect(css).toContain("@media (forced-colors: active)");
        expect(css).not.toContain("text-blue");
        expect(css).not.toContain("#615cff");
        expect(css).not.toContain("linear-gradient");
    });
});
