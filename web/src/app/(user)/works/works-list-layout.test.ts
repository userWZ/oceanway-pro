import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("works list Ocean Foundation contract", () => {
    it("uses the shared surfaces while keeping publication query and action boundaries", async () => {
        const page = await readFile(resolve(process.cwd(), "src/app/(user)/works/page.tsx"), "utf8");

        expect(page).toContain('data-ocean-page="works"');
        expect(page).toContain("listWorkPublications({ page, pageSize: PAGE_SIZE");
        expect(page).toContain("debouncedKeyword");
        expect(page).toContain("parseInitialSource");
        expect(page).toContain("WorkPublicationEditor");
        expect(page).toContain("submitWorkPublication");
        expect(page).toContain("revokeWorkPublication");
        expect(page).toContain("relistWorkPublication");
        expect(page).toContain("deleteWorkPublication");
        expect(page).toContain("submitWorkAppeal");
        expect(page).toContain("OceanContentCard");
        expect(page).toContain("OceanGlassCard");
        expect(page).toContain("OceanLoadingShell");
        expect(page).toContain("OceanStatusCluster");
        expect(page).toContain("OceanDialog");
        expect(page).toContain("OceanReveal");
        expect(page).not.toContain("OceanAmbientBackground");
        expect(page).not.toContain("CompactEmptyState");
        expect(page).not.toContain("bg-background");

        expect(page).toContain("WorkPublicationCard");
        expect(page).toContain("currentPreview");
        expect(page).toContain("imagePreviewUrl");
        expect(page).toContain("onSubmit");
        expect(page).toContain("onTakeDown");
        expect(page).toContain("onRelist");
        expect(page).toContain("onDelete");
        expect(page).toContain("onCopy");
        expect(page).toContain("onPreview");
        expect(page).toContain("onAppeal");
    });

    it("keeps the material neutral and responsive", async () => {
        const css = await readFile(resolve(process.cwd(), "src/app/(user)/works/works-page.module.css"), "utf8");

        expect(css).toContain("--ocean-air-text");
        expect(css).toContain("--ocean-glass-control-edge");
        expect(css).toContain("@media (max-width: 640px)");
        expect(css).toContain("@media (prefers-reduced-motion: reduce)");
        expect(css).toContain("@media (prefers-reduced-transparency: reduce)");
        expect(css).toContain("@media (forced-colors: active)");
        expect(css).not.toContain("text-blue");
        expect(css).not.toContain("#615cff");
    });

    it("keeps the publication editor inside the same glass contract", async () => {
        const [editor, css] = await Promise.all([readFile(resolve(process.cwd(), "src/app/(user)/works/components/work-publication-editor.tsx"), "utf8"), readFile(resolve(process.cwd(), "src/app/(user)/works/works-page.module.css"), "utf8")]);

        expect(editor).toContain("editorModal");
        expect(editor).toContain("editorSection");
        expect(editor).toContain("editorMediaCard");
        expect(editor).toContain("editorVisibilityNote");
        expect(editor).not.toMatch(/(?:text|bg|border)-(stone|blue|rose|emerald|amber)-/);
        for (const token of ["--ocean-air-text", "--ocean-glass-control-edge", "--ocean-glass-blur", "backdrop-filter", "editorModal", "forced-colors: active"]) {
            expect(css).toContain(token);
        }
    });
});
