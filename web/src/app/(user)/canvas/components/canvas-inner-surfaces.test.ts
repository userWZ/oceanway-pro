import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const componentRoot = resolve(process.cwd(), "src/app/(user)/canvas/components");

async function source(relativePath: string) {
    return readFile(resolve(componentRoot, relativePath), "utf8");
}

describe("canvas inner surface Ocean Foundation contract", () => {
    it("keeps Agent and asset surfaces on the shared glass material", async () => {
        const [assistant, chat, assets] = await Promise.all([source("canvas-assistant-panel.tsx"), source("canvas-agent-chat-ui.tsx"), source("canvas-assets-panel.tsx")]);

        expect(assistant).toContain('data-canvas-surface="agent-panel"');
        expect(assistant).toContain("OceanGlassCard");
        expect(chat).toContain('data-canvas-surface="agent-composer"');
        expect(chat).toContain('data-canvas-surface="agent-tabs"');
        expect(chat).not.toContain("text-sky-500");
        expect(chat).not.toContain("#2563eb");
        expect(assets).toContain('data-canvas-surface="assets-panel"');
        expect(assets).toContain('data-canvas-surface="assets-filters"');
        expect(assets).toContain("canvas-assets-drawer");
    });

    it("keeps config, settings and context menus tokenized without changing their behavior hooks", async () => {
        const [composer, nodePanel, settings, context] = await Promise.all([source("canvas-config-composer.tsx"), source("canvas-config-node-panel.tsx"), source("canvas-settings-popover-shell.tsx"), source("canvas-context-menu.tsx")]);

        expect(composer).toContain('data-canvas-surface="config-composer"');
        expect(composer).toContain("!overflow-visible");
        expect(composer).toContain("styles.portalSurface");
        expect(nodePanel).toContain('data-canvas-surface="config-mode-menu"');
        expect(nodePanel).toContain("styles.portalSurface");
        expect(nodePanel).toContain("canvas-config-details-toggle");
        expect(settings).toContain('data-canvas-surface="settings-popover"');
        expect(settings).toContain("styles.portalSurface");
        expect(settings).toContain("var(--ocean-glass-shadow)");
        expect(context).toContain('data-canvas-surface="context-menu"');
        expect(context).toContain("styles.portalSurface");
        expect(context).toContain("styles.portalItem");
        expect(context).toContain("theme.node.danger");
        expect(context).not.toContain("#f87171");
    });

    it("provides reduced transparency, motion and forced-colors fallbacks for portalled surfaces", async () => {
        const css = await source("canvas-editor-chrome.module.css");

        for (const token of ['data-canvas-surface="agent-panel"', 'data-canvas-surface="assets-panel"', ".canvas-agent-composer-surface", ".canvas-config-mode-menu", ".portalSurface", ".portalItem"]) {
            expect(css).toContain(token);
        }
        expect(css).toContain("-webkit-backdrop-filter");
        expect(css).toContain("@media (prefers-reduced-transparency: reduce)");
        expect(css).toContain("@media (prefers-reduced-motion: reduce)");
        expect(css).toContain("@media (forced-colors: active)");
    });
});
