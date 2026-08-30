import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const componentRoot = resolve(process.cwd(), "src/app/(user)/canvas/components");
const editorRoot = resolve(process.cwd(), "src/app/(user)/canvas/[id]");

async function source(relativePath: string) {
    return readFile(resolve(componentRoot, relativePath), "utf8");
}

describe("canvas editor chrome Ocean Foundation contract", () => {
    it("keeps the editor shell and CanvasSurface ownership unchanged", async () => {
        const page = await readFile(resolve(editorRoot, "canvas-client-page.tsx"), "utf8");

        expect(page).toContain('data-ocean-page="canvas-editor"');
        expect(page).toContain('data-ocean-editor-chrome="foundation"');
        expect(page).toContain("CanvasLoadingShell");
        expect(page).toContain("<CanvasSurface");
        expect(page).toContain("<OceanSpotlight");
        expect(page).toContain("data-ocean-fullscreen-atmosphere");
        expect(page).toContain("<CanvasTopBar");
        expect(page).toContain("<CanvasToolbar");
        expect(page).toContain("<CanvasZoomControls");
        expect(page).not.toContain("CanvasRefreshShell");
        expect(page).not.toContain("OceanCanvasKit");
    });

    it("uses one Foundation glass surface per chrome group and preserves top-bar callbacks", async () => {
        const topBar = await source("canvas-top-bar.tsx");

        expect(topBar).toContain('import { OceanGlassCard } from "@/components/ocean"');
        expect(topBar).toContain('data-ocean-chrome="topbar"');
        expect(topBar).toContain('data-ocean-chrome-surface="topbar-left"');
        expect(topBar).toContain('data-ocean-chrome-surface="topbar-right"');
        for (const callback of ["onWorkbench", "onDeleteProject", "onImportImage", "onUndo", "onRedo", "onToggleAssets", "onToggleAgent"]) {
            expect(topBar).toContain(callback);
        }
        for (const label of ["打开画布菜单", "打开 Agent", "打开资产面板", "快捷键"]) {
            expect(topBar).toContain(label);
        }
        expect(topBar).not.toContain("focus-visible:ring-sky");
    });

    it("keeps toolbar and zoom hooks while moving their material to OceanGlassCard", async () => {
        const [toolbar, zoom] = await Promise.all([source("canvas-toolbar.tsx"), source("canvas-zoom-controls.tsx")]);

        expect(toolbar).toContain('import { OceanGlassCard } from "@/components/ocean"');
        expect(toolbar).toContain('data-ocean-chrome="toolbar"');
        expect(toolbar).toContain('data-ocean-chrome-surface="toolbar"');
        expect(toolbar).toContain('data-ocean-chrome-surface="appearance"');
        expect(toolbar).toContain("ref={wrapRef}");
        expect(toolbar).toContain("styles.toolbarDock");
        for (const callback of ["onAddImage", "onAddPanorama", "onAddVideo", "onAddAudio", "onAddText", "onAddConfig", "onUndo", "onRedo", "onUpload", "onDelete", "onClear", "onOpenAssets"]) {
            expect(toolbar).toContain(callback);
        }
        for (const label of ["切换到框选模式", "撤销", "重做", "上传素材", "资产", "画布外观", "清空画布"]) {
            expect(toolbar).toContain(label);
        }

        expect(zoom).toContain('import { OceanGlassCard } from "@/components/ocean"');
        expect(zoom).toContain('data-ocean-chrome="zoom"');
        expect(zoom).toContain('data-ocean-chrome-surface="zoom"');
        expect(zoom).toContain("styles.zoomDock");
        for (const label of ["关闭小地图", "打开小地图", "重置视图", "放大/缩小画布", "快捷键"]) {
            expect(zoom).toContain(label);
        }
        expect(zoom).toContain("onScaleChange");
        expect(zoom).toContain("onReset");
        expect(zoom).toContain("onToggleMiniMap");
    });

    it("defines neutral, adaptive glass chrome without a second renderer", async () => {
        const css = await source("canvas-editor-chrome.module.css");

        for (const token of ["--ocean-glass", "--ocean-glass-edge", "--ocean-glass-control-shadow", "--ocean-air-text", "--ocean-air-focus"]) {
            expect(css).toContain(token);
        }
        expect(css).toContain("backdrop-filter");
        expect(css).toContain("--ocean-card-radius");
        expect(css).toContain("@media (prefers-reduced-transparency: reduce)");
        expect(css).toContain("@media (prefers-reduced-motion: reduce)");
        expect(css).toContain("@media (forced-colors: active)");
        expect(css).not.toContain("#615cff");
        expect(css).not.toContain("text-blue");
        expect(css).not.toContain("feDisplacementMap");
        expect(css).not.toContain("<canvas");
    });
});
