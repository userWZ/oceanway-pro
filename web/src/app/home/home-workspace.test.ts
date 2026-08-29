import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("OceanWay Liquid Glass home workspace", () => {
    it("owns the Agent result stream while removing the standalone create route", async () => {
        const [homePage, homeAgent] = await Promise.all([
            readFile(resolve(process.cwd(), "src/app/page.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/app/home/home-agent-workspace.tsx"), "utf8"),
        ]);

        await expect(access(resolve(process.cwd(), "src/app/(user)/create/page.tsx"))).rejects.toThrow();
        expect(homePage).toContain("<HomeWorkspace />");
        expect(homeAgent).toContain('data-ocean-page="home-agent"');
        expect(homeAgent).toContain('router.replace("/")');
        expect(homeAgent).toContain("createConversationHref(agent.conversationId)");
    });

    it("keeps the existing VOZEB data and creation flows behind the redesigned UI", async () => {
        const source = await readFile(resolve(process.cwd(), "src/app/home/home-workspace.tsx"), "utf8");

        expect(source).toContain("useHomeActions()");
        expect(source).toContain("<HomeAgentPanel");
        expect(source).toContain('aria-label="Agent 指令台"');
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
        const [composer, lens, material, glassSurface, glassStyles] = await Promise.all([
            readFile(resolve(process.cwd(), "src/components/ocean/composer/ocean-agent-composer.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/ocean/surfaces/ocean-glass-surface.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/layout/ocean-liquid-glass-material.ts"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/ui/react-bits-glass-surface.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/app/styles/global-liquid-glass.css"), "utf8"),
        ]);

        expect(source).toContain("/oceanway-workspace/brand-visual-board.webp");
        expect(source).toContain('aria-label="Agent 指令台"');
        expect(source).toContain('data-ocean-home-scroll-root="true"');
        expect(source).toContain('aria-label="项目与素材分类"');
        expect(source).toContain('aria-label="快速创建"');
        expect(composer).toContain("maxLength={resolvedMaxLength}");
        expect(composer).toContain("event.nativeEvent.isComposing");
        expect(composer).toContain("Enter 发送 · Shift + Enter 换行");
        expect(composer).toContain('data-ready={prompt.trim() ? "true" : "false"}');
        expect(source).toContain("<HomeAgentPanel");
        const homeAgent = await readFile(resolve(process.cwd(), "src/app/home/home-agent-panel.tsx"), "utf8");
        expect(source).toContain('from "@/components/ocean"');
        expect(source).toContain("<UserStatusActions showThemeToggle={false} />");
        expect(source).toContain("OceanReveal");
        expect(source).toContain("OceanTilt");
        expect(composer).toContain("OceanSpotlight");
        expect(composer).toContain("OceanReveal");
        expect(homeAgent).toContain("<CreativeComposer");
        expect(homeAgent).toContain("useCreateAgent");
        expect(homeAgent).toContain("createConversationHref");
        expect(styles).toContain("backdrop-filter");
        expect(styles).toContain(".agentPanelContent");
        expect(styles).toContain(".composerSurface:focus-within");
        expect(styles).toMatch(/\.agentPanel \{[\s\S]*?grid-column: 1 \/ -1;[\s\S]*?justify-self: center;[\s\S]*?width: min\(100%, 1080px\);/);
        expect(styles).toContain("prefers-reduced-motion: reduce");
        expect(lens).toContain('className={cn("ocean-glass-surface", className)}');
        expect(lens).toContain("data-ocean-glass-surface={surfaceId}");
        expect(lens).toContain('data-ocean-glass-renderer="react-bits"');
        expect(lens).toContain("data-ocean-glass-blur-amount");
        expect(lens).toContain("data-ocean-glass-chromatic-aberration");
        expect(lens).toContain("toReactBitsGlassSurfaceProps");
        expect(material).toContain("toReactBitsGlassSurfaceProps");
        expect(material).toContain("oceanGlassElasticityShift");
        expect(glassStyles).toContain("background: var(--ocean-glass);");
        expect(glassStyles).toContain("saturate(var(--ocean-glass-saturation))");
        expect(glassSurface).toContain("feDisplacementMap");
        expect(glassSurface).toContain("supportsSvgFilters");
    });

    it("keeps the active home typography within the Ocean font-weight scale", async () => {
        const [styles, sidebar] = await Promise.all([readFile(resolve(process.cwd(), "src/app/home/home-workspace.module.css"), "utf8"), readFile(resolve(process.cwd(), "src/components/layout/app-sidebar.tsx"), "utf8")]);

        const unsupportedWeights = Array.from(styles.matchAll(/font-weight:\s*([0-9]+)/g), (match) => match[1]).filter((weight) => !["400", "500", "600"].includes(weight));
        expect(unsupportedWeights).toEqual([]);
        expect(sidebar).not.toContain("font-[650]");
        expect(sidebar).toContain("font-semibold");
    });
});
