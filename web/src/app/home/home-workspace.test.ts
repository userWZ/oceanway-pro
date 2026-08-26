import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("OceanWay Liquid Glass home workspace", () => {
    it("keeps the existing VOZEB data and creation flows behind the redesigned UI", async () => {
        const source = await readFile(resolve(process.cwd(), "src/app/home/home-workspace.tsx"), "utf8");

        expect(source).toContain("useHomeActions()");
        expect(source).toContain("startCreating(prompt, selectedMode.agentMode)");
        expect(source).toContain("listCanvasProjectSummaries");
        expect(source).toContain("listLibraryAssetPage");
        expect(source).toContain('openProtectedPath("/assets")');
        expect(source).toContain('id: "audio"');
        expect(source).not.toContain('{ id: "model", label: "模型", icon:');
        expect(source).not.toContain("localStorage");
    });

    it("uses project-owned OceanWay imagery and exposes the primary workspace interactions", async () => {
        const source = await readFile(resolve(process.cwd(), "src/app/home/home-workspace.tsx"), "utf8");
        const styles = await readFile(resolve(process.cwd(), "src/app/home/home-workspace.module.css"), "utf8");
        const lens = await readFile(resolve(process.cwd(), "src/app/home/liquid-glass-lens.tsx"), "utf8");

        expect(source).toContain("/oceanway-workspace/brand-visual-board.webp");
        expect(source).toContain('aria-label="Agent 指令台"');
        expect(source).toContain('aria-label="项目与素材分类"');
        expect(source).toContain('aria-label="快速创建"');
        expect(source).toContain("maxLength={4000}");
        expect(source).toContain("event.nativeEvent.isComposing");
        expect(source).toContain("Enter 发送 · Shift + Enter 换行");
        expect(source).toContain('data-ready={prompt.trim() ? "true" : "false"}');
        expect(source).toContain("<LiquidGlassLens className={styles.agentPanel}");
        expect(styles).toContain("backdrop-filter");
        expect(styles).toContain(".agentPanelContent");
        expect(styles).toContain(".composerSurface:focus-within");
        expect(styles).toMatch(/\.agentPanel \{[\s\S]*?grid-column: 1 \/ -1;[\s\S]*?justify-self: center;[\s\S]*?width: min\(100%, 820px\);/);
        expect(styles).toContain("prefers-reduced-motion: reduce");
        expect(lens).toContain('from "simple-liquid-glass"');
        expect(lens).toContain("aberrationIntensity={0.65}");
    });
});
