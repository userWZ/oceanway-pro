import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const componentRoot = resolve(process.cwd(), "src/app/(user)/canvas/components");

async function source(relativePath: string) {
    return readFile(resolve(componentRoot, relativePath), "utf8");
}

describe("canvas node and chrome Ocean Air contract", () => {
    it("uses one tokenized surface for node hover actions and media affordances", async () => {
        const [toolbar, content] = await Promise.all([source("canvas-node-hover-toolbar.tsx"), source("canvas-node-content.tsx")]);

        expect(toolbar).toContain("styles.nodeToolbar");
        expect(toolbar).toContain("styles.nodeToolbarAction");
        expect(toolbar).toContain("max-w-[calc(100vw-32px)]");
        expect(toolbar).toContain("toolbarLeft");
        expect(toolbar).toContain("theme.node.danger");
        expect(toolbar).not.toContain("#ef4444");

        for (const token of ["styles.nodeResourceBadge", "styles.nodeMediaFrame", "styles.nodeBatchControl", "styles.nodeBatchPrimary", "styles.nodeImageInfo"]) {
            expect(content).toContain(token);
        }
        for (const legacyColor of ["bg-[#2f80ff]", "bg-black/35", "bg-black", "text-[#2f80ff]"]) {
            expect(content).not.toContain(legacyColor);
        }
    });

    it("keeps the canvas top bar flat while preserving toolbar glass fallbacks", async () => {
        const [topBar, toolbar, css] = await Promise.all([source("canvas-top-bar.tsx"), source("canvas-toolbar.tsx"), source("canvas-editor-chrome.module.css")]);

        expect(topBar).toContain("styles.compactAgentStatus");
        expect(topBar).toContain("styles.shortcutKey");
        expect(topBar).not.toContain("hover:bg-black");
        expect(topBar).not.toContain("#22c55e");
        expect(topBar).not.toContain("#f59e0b");
        expect(toolbar).toContain('data-ocean-chrome-surface="toolbar"');
        expect(toolbar).toContain("styles.toolbarButton");
        expect(toolbar).toContain("styles.toolbarTip");

        expect(css).toContain("background: transparent !important");
        expect(css).toContain("box-shadow: none !important");
        expect(css).toContain(".nodeToolbar");
        expect(css).toContain("--ocean-glass-control-shadow");
        expect(css).toContain("@supports not ((backdrop-filter: blur(1px))");
        expect(css).toContain("@media (prefers-reduced-transparency: reduce)");
        expect(css).toContain("@media (forced-colors: active)");
    });
});
