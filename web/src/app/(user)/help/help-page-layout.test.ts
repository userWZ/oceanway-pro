import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("help page Ocean Foundation contract", () => {
    it("uses shared surfaces without changing the help behavior owner", async () => {
        const [page, elements] = await Promise.all([readFile(resolve(process.cwd(), "src/app/(user)/help/page.tsx"), "utf8"), readFile(resolve(process.cwd(), "src/app/(user)/help/help-elements.tsx"), "utf8")]);

        expect(page).toContain('data-ocean-page="help"');
        expect(page).toContain("OceanGlassCard");
        expect(page).toContain("OceanContentCard");
        expect(page).toContain("OceanReveal");
        expect(page).toContain("OceanStatusCluster");
        expect(page).toContain("OceanUtilityControl");
        expect(page).toContain("searchHelpArticles");
        expect(page).toContain("findHelpArticle");
        expect(page).toContain('searchParams.set("section", id)');
        expect(page).toContain('getElementById("help-article")');
        expect(page).toContain('aria-label="搜索帮助内容"');
        expect(page).toContain('aria-current={active ? "page" : undefined}');
        expect(page).not.toContain("OceanAmbientBackground");
        expect(page).not.toContain("WebGL");
        expect(page).not.toContain("text-blue");

        expect(elements).toContain('aria-label="操作流程"');
        expect(elements).toContain("<ol");
        expect(elements).toContain("<details");
        expect(elements).toContain("<summary");
        expect(elements).toContain("HelpFaqList");
        expect(elements).not.toContain("help-content.ts");
    });

    it("keeps the material neutral and adaptive", async () => {
        const css = await readFile(resolve(process.cwd(), "src/app/(user)/help/help-page.module.css"), "utf8");

        expect(css).toContain("--ocean-air-text");
        expect(css).toContain("--ocean-glass-control-edge");
        expect(css).toContain("@media (max-width: 760px)");
        expect(css).toContain("@media (max-width: 420px)");
        expect(css).toContain("@media (prefers-reduced-motion: reduce)");
        expect(css).toContain("@media (prefers-reduced-transparency: reduce)");
        expect(css).toContain("@media (forced-colors: active)");
        expect(css).not.toContain("#20242a");
        expect(css).not.toContain("text-blue");
        expect(css).not.toContain("rgba(");
    });
});
