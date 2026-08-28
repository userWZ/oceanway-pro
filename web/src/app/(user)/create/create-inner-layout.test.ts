import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const createRoot = resolve(process.cwd(), "src/app/(user)/create");

async function readCreateFile(path: string) {
    return readFile(resolve(createRoot, path), "utf8");
}

describe("create inner Ocean surface contract", () => {
    it("keeps the high-visibility create surfaces on shared glass and neutral text hooks", async () => {
        const [pageStyles, composer, assets, overview, messages, video] = await Promise.all([
            readCreateFile("create-page.module.css"),
            readCreateFile("components/creative-composer.tsx"),
            readCreateFile("components/creative-assets-panel.tsx"),
            readCreateFile("components/create-workbench-overview.tsx"),
            readCreateFile("components/creative-messages.tsx"),
            readCreateFile("components/creative-video-result.tsx"),
        ]);

        expect(pageStyles).toContain(".glassPanel");
        expect(pageStyles).toContain(".glassControl");
        expect(pageStyles).toContain(".neutralText");
        expect(pageStyles).toContain("-webkit-backdrop-filter");
        expect(composer).toContain("styles.glassControl");
        expect(composer).toContain("styles.primaryControl");
        expect(assets).toContain("styles.panelSurface");
        expect(assets).toContain("styles.mediaTile");
        expect(overview).toContain("styles.glassPanel");
        expect(messages).toContain("styles.mediaFrame");
        expect(video).toContain("styles.videoProgress");
    });

    it("provides non-glass fallbacks and keeps the inner surfaces free of extra renderers", async () => {
        const [pageStyles, ...surfaceFiles] = await Promise.all([
            readCreateFile("create-page.module.css"),
            readCreateFile("components/creative-composer.tsx"),
            readCreateFile("components/creative-assets-panel.tsx"),
            readCreateFile("components/create-workbench-overview.tsx"),
            readCreateFile("components/create-inspiration-gallery.tsx"),
            readCreateFile("components/creative-messages.tsx"),
        ]);

        expect(pageStyles).toContain("prefers-reduced-transparency: reduce");
        expect(pageStyles).toContain("forced-colors: active");
        expect(pageStyles).toContain("backdrop-filter: none");
        for (const source of surfaceFiles) {
            expect(source).not.toContain("<canvas");
            expect(source).not.toContain("OceanAmbientBackground");
        }
    });
});
