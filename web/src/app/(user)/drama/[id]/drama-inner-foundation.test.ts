import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const editorRoot = resolve(process.cwd(), "src/app/(user)/drama/[id]");

async function readEditorFile(name: string) {
    return readFile(resolve(editorRoot, name), "utf8");
}

describe("drama inner Ocean Foundation contract", () => {
    it("marks Agent, asset and generation surfaces without changing their runtime ownership", async () => {
        const [agent, history, mention, assets, assetEditor, generation] = await Promise.all([
            readEditorFile("drama-agent-panel.tsx"),
            readEditorFile("drama-agent-history.tsx"),
            readEditorFile("drama-agent-mention-picker.tsx"),
            readEditorFile("drama-assets-panel.tsx"),
            readEditorFile("drama-asset-editor-drawer.tsx"),
            readEditorFile("drama-generation-panel.tsx"),
        ]);

        for (const marker of ["data-drama-agent-panel-content", "data-drama-agent-panel-header", "data-drama-agent-message-scroll", "data-drama-agent-message-bubble", 'data-ocean-pattern="agent-composer"']) {
            expect(agent).toContain(marker);
        }
        expect(agent).toContain('className="drama-agent-history-popover"');
        expect(agent).toContain('className="drama-agent-mention-popover"');
        expect(agent).not.toContain("bg-primary/10 !text-primary");
        expect(history).toContain('data-ocean-pattern="agent-history"');
        expect(history).not.toContain("bg-primary/10 text-primary");
        expect(mention).toContain('data-ocean-pattern="agent-mention-picker"');
        expect(mention).not.toContain("bg-primary/10 text-primary");

        for (const marker of ['data-ocean-pattern="asset-browser"', "data-drama-asset-tab", "data-drama-asset-card", "data-drama-asset-media", "data-drama-asset-card-details", 'data-ocean-pattern="asset-source-strip"']) {
            expect(assets).toContain(marker);
        }
        expect(assets).not.toContain("hover:shadow-[0_6px_18px_rgba");
        expect(assetEditor).toContain('rootClassName="drama-asset-editor-modal"');
        expect(assetEditor).toContain('rootClassName="drama-asset-editor-drawer"');
        expect(assetEditor).toContain("data-drama-asset-editor-content");

        for (const marker of [
            'data-ocean-pattern="media-generation-panel"',
            "data-drama-generation-progress",
            'data-ocean-pattern="generation-tools"',
            'data-ocean-pattern="generation-task-list"',
            "data-drama-readiness-item",
            "data-drama-shot-task-status",
        ]) {
            expect(generation).toContain(marker);
        }
        expect(generation).toContain("focus-visible:ring-[var(--ocean-air-focus)]");
        expect(generation).not.toContain("focus-visible:ring-violet");
        expect(generation).not.toContain("text-blue-");
    });

    it("uses one tokenized glass contract with accessible fallbacks for every inner stage", async () => {
        const css = await readEditorFile("drama-editor-chrome.module.css");
        const [page, projectSections, script, scriptWorkspace, scene, storyboard] = await Promise.all([
            readEditorFile("page.tsx"),
            readEditorFile("drama-project-sections.tsx"),
            readEditorFile("drama-rich-script-editor.tsx"),
            readEditorFile("drama-script-workspace.tsx"),
            readEditorFile("drama-scene-structure.tsx"),
            readEditorFile("drama-storyboard-shot-card.tsx"),
        ]);
        const source = [page, projectSections, script, scriptWorkspace, scene, storyboard].join("\n");

        for (const token of ["--ocean-glass", "--ocean-glass-strong", "--ocean-glass-edge", "--ocean-glass-divider", "--ocean-glass-shadow", "--ocean-air-text", "--ocean-air-focus"]) {
            expect(css).toContain(token);
        }
        for (const marker of ["data-drama-storyboard-surface", "data-drama-storyboard-card", "data-drama-storyboard-content", "data-drama-script-surface", "data-drama-script-scene-panel", "data-drama-script-editor", "data-drama-script-content"]) {
            expect(source).toContain(marker);
        }
        expect(css).toContain("backdrop-filter");
        expect(css).toContain("color-mix(in srgb");
        expect(css).toContain("@supports not ((backdrop-filter");
        expect(css).toContain("@media (prefers-reduced-transparency: reduce)");
        expect(css).toContain("@media (prefers-reduced-motion: reduce)");
        expect(css).toContain("@media (forced-colors: active)");
        expect(css).toContain(".drama-agent-drawer");
        expect(css).toContain(".drama-asset-editor-drawer");
        expect(css).not.toContain("rgba(");
        expect(css).not.toContain("#615cff");
        expect(source).not.toContain("OceanAmbientBackground");
        expect(source).not.toContain("<canvas");
        expect(projectSections).not.toContain("violet-");
        expect(script).not.toContain("violet-");
        expect(scene).not.toContain("violet-");
        expect(storyboard).not.toContain("violet-");
    });
});
