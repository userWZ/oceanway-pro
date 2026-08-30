import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const editorRoot = resolve(process.cwd(), "src/app/(user)/drama/[id]");

async function readEditorFile(name: string) {
    return readFile(resolve(editorRoot, name), "utf8");
}

describe("drama editor Ocean Foundation chrome contract", () => {
    it("adds an Ocean editor shell without changing loading or routing semantics", async () => {
        const page = await readEditorFile("page.tsx");

        expect(page).toContain('data-ocean-page="drama-editor"');
        expect(page).toContain('data-ocean-editor-chrome="foundation"');
        expect(page).toContain("OceanGlassCard");
        expect(page).toContain("OceanLoadingShell");
        expect(page).toContain("<DramaWorkspaceHeader");
        expect(page).toContain("<DramaEpisodeSidebar");
        expect(page).toContain("<DramaAgentPanel");
        expect(page).toContain("<OceanSpotlight");
        expect(page).toContain("data-ocean-fullscreen-atmosphere");
        expect(page).toContain("<DramaVersionModal");
        expect(page).toContain("loadProject(projectId)");
        expect(page).toContain('router.push("/drama")');
        expect(page).toContain("data-drama-workspace-body");
        expect(page).toContain("data-drama-production-scroll");
        expect(page).toContain("data-drama-script-global-bar");
        expect(page).not.toContain("OceanAmbientBackground");
        expect(page).not.toContain("<canvas");
    });

    it("keeps the drama state machine and editor callbacks in place", async () => {
        const page = await readEditorFile("page.tsx");

        for (const callback of ["updateProject", "updateEpisode", "updateShot", "applyContentAnalysis", "applyVisualAnalysis", "createVersion", "listVersions", "restoreVersion", "analyzeScript", "designVisuals"]) {
            expect(page).toContain(callback);
        }
        for (const state of ["script", "review", "storyboard", "generate", "assetsOpen", "episodeNavigatorOpen", "agentOpen", "analyzing", "designing", "versionsOpen"]) {
            expect(page).toContain(state);
        }
        for (const marker of ["data-drama-stage", "data-drama-workspace", "data-drama-production-surface", "data-drama-script-global-bar"]) {
            expect(page).toContain(marker);
        }
    });

    it("defines one adaptive material contract with responsive fallbacks", async () => {
        const css = await readEditorFile("drama-editor-chrome.module.css");

        for (const token of ["--ocean-glass", "--ocean-glass-edge", "--ocean-glass-shadow", "--ocean-air-text", "--ocean-air-focus"]) {
            expect(css).toContain(token);
        }
        expect(css).toContain("backdrop-filter");
        expect(css).toContain("border-radius: 20px");
        expect(css).toContain("@media (max-width: 767px)");
        expect(css).toContain("@media (prefers-reduced-transparency: reduce)");
        expect(css).toContain("@media (prefers-reduced-motion: reduce)");
        expect(css).toContain("@media (forced-colors: active)");
        expect(css).not.toContain("text-blue");
        expect(css).not.toContain("#615cff");
        expect(css).not.toContain("OceanAmbientBackground");
    });
});
