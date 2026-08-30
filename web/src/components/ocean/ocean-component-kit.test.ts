import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const componentRoot = resolve(process.cwd(), "src/components/ocean");

describe("OceanWay reusable component kit", () => {
    it("exports the shared surface, background and motion primitives", async () => {
        const source = await readFile(resolve(componentRoot, "index.ts"), "utf8");

        for (const name of [
            "OceanAmbientBackground",
            "MoltenMetal",
            "observeMoltenMetalContextLoss",
            "OceanAgentComposer",
            "OceanGlassCard",
            "OceanGlassSurface",
            "OceanSpotlight",
            "OceanTilt",
            "OceanMagnetic",
            "OceanReveal",
            "OceanShinyText",
            "OceanBlurText",
            "OceanClickSpark",
            "OceanWorkspaceShell",
            "OceanSidebar",
            "OceanMobileDrawer",
            "OceanDialog",
            "OceanDrawer",
            "OceanPopover",
            "OceanFilterBar",
            "OceanDataTable",
            "OceanUtilityControl",
            "OceanContentCard",
            "OceanContextRail",
            "OceanStatusCluster",
            "OceanNotice",
            "OceanTooltip",
            "OceanSwitch",
            "OceanCheckbox",
            "OceanRangeField",
            "OceanSegmentedControl",
            "OceanPagination",
            "OceanVideoQualityField",
            "OceanSuggestedPositiveIntegerField",
            "OceanPositiveNumberField",
            "OceanSwitchPreference",
            "OceanPromptCard",
            "OceanPromptDetail",
            "OceanMediaBrowser",
            "OceanLoadingShell",
            "OceanCanvasStage",
            "OceanGlareHover",
            "OceanAnimatedList",
            "OceanCountUp",
            "OceanGradientText",
            "OceanGradualBlur",
            "OceanLogoLoop",
            "OceanPixelSwap",
            "OceanRotatingText",
            "OceanScrollExpand",
            "OceanAuthKit",
            "OceanInstallWizardKit",
        ]) {
            expect(source).toContain(name);
        }
        expect(source).toContain("type OceanGlassMaterial");
        expect(source).toContain("resolveOceanGlassMaterial");
    });

    it("keeps SVG distortion an explicit focal-surface opt-in", async () => {
        const source = await readFile(resolve(componentRoot, "surfaces/ocean-glass-surface.tsx"), "utf8");
        const surfaceStyles = await readFile(resolve(process.cwd(), "src/components/ui/react-bits-glass-surface.module.css"), "utf8");

        expect(source).toContain("enableDistortion = false");
        expect(source).toContain("enableSvgDistortion={enableDistortion}");
        expect(source).toContain('data-ocean-glass-distortion={enableDistortion ? "svg" : "css"}');
        expect(surfaceStyles).toContain("var(--ocean-glass-shadow");
        expect(surfaceStyles).not.toContain("0 0 10px 4px");
        expect(surfaceStyles).not.toContain("inset 0 1px 0 var(--ocean-glass-rim");
    });

    it("keeps Ant Design popovers on one material surface", async () => {
        const overlaySource = await readFile(resolve(componentRoot, "overlays/ocean-overlays.tsx"), "utf8");
        const overlayStyles = await readFile(resolve(componentRoot, "overlays/ocean-overlays.module.css"), "utf8");

        expect(overlaySource).toContain("classNames");
        expect(overlayStyles).toContain(".ant-popover-container");
        expect(overlayStyles).toContain("border: 1px solid var(--ocean-glass-edge)");
        expect(overlayStyles).toContain("box-shadow: var(--ocean-glass-control-shadow)");
        expect(overlayStyles).not.toContain("inset 0 1px 0");
    });

    it("keeps pointer motion out of React render loops", async () => {
        const sources = await Promise.all([readFile(resolve(componentRoot, "motion/ocean-spotlight.tsx"), "utf8"), readFile(resolve(componentRoot, "motion/ocean-tilt.tsx"), "utf8"), readFile(resolve(componentRoot, "motion/ocean-magnetic.tsx"), "utf8")]);

        for (const source of sources) {
            expect(source).toContain("requestAnimationFrame");
            expect(source).toContain("style.setProperty");
            expect(source).not.toContain("useState");
        }
    });

    it("provides a reduced-motion path for both reveal and ambient rendering", async () => {
        const [reveal, revealStyles, background, backgroundStyles, moltenMetal, moltenMetalStyles, blurText, clickSpark, glareHover, animatedList, countUp, logoLoop, rotatingText, scrollExpand] = await Promise.all([
            readFile(resolve(componentRoot, "motion/ocean-reveal.tsx"), "utf8"),
            readFile(resolve(componentRoot, "motion/ocean-reveal.module.css"), "utf8"),
            readFile(resolve(componentRoot, "backgrounds/ocean-ambient-background.tsx"), "utf8"),
            readFile(resolve(componentRoot, "backgrounds/ocean-ambient-background.module.css"), "utf8"),
            readFile(resolve(componentRoot, "backgrounds/molten-metal.tsx"), "utf8"),
            readFile(resolve(componentRoot, "backgrounds/molten-metal.module.css"), "utf8"),
            readFile(resolve(componentRoot, "motion/ocean-blur-text.tsx"), "utf8"),
            readFile(resolve(componentRoot, "motion/ocean-click-spark.tsx"), "utf8"),
            readFile(resolve(componentRoot, "motion/ocean-glare-hover.tsx"), "utf8"),
            readFile(resolve(componentRoot, "motion/ocean-animated-list.tsx"), "utf8"),
            readFile(resolve(componentRoot, "motion/ocean-count-up.tsx"), "utf8"),
            readFile(resolve(componentRoot, "motion/ocean-logo-loop.tsx"), "utf8"),
            readFile(resolve(componentRoot, "motion/ocean-rotating-text.tsx"), "utf8"),
            readFile(resolve(componentRoot, "motion/ocean-scroll-expand.tsx"), "utf8"),
        ]);

        expect(reveal).toContain("prefers-reduced-motion: reduce");
        expect(revealStyles).toContain("prefers-reduced-motion: reduce");
        expect(revealStyles).toContain("prefers-reduced-transparency: reduce");
        expect(background).toContain("prefers-reduced-transparency: reduce");
        expect(background).toContain("WEBGL_lose_context");
        expect(background).toContain("syncRunningRef");
        expect(backgroundStyles).toContain("ocean-ambient-drift");
        expect(backgroundStyles).toContain('.root[data-renderer="webgl"] .fallback');
        expect(backgroundStyles).toContain("animation: none");
        expect(background).toContain("forced-colors: active");
        expect(moltenMetal).toContain('from "ogl"');
        expect(moltenMetal).toContain("WEBGL_lose_context");
        expect(moltenMetal).toContain("MoltenMetal");
        expect(moltenMetal).toContain('typeof ResizeObserver === "function"');
        expect(moltenMetal).toContain('typeof IntersectionObserver === "function"');
        expect(moltenMetalStyles).toContain("prefers-reduced-transparency: reduce");
        expect(blurText).toContain("prefers-reduced-transparency: reduce");
        expect(blurText).toContain("forced-colors: active");
        expect(blurText).toContain("Intl.Segmenter");
        expect(clickSpark).toContain("Number.isFinite");
        expect(clickSpark).toContain("event.detail === 0");
        expect(clickSpark).toContain("forced-colors: active");
        expect(glareHover).toContain("prefers-reduced-transparency: reduce");
        expect(glareHover).toContain("forced-colors: active");
        expect(glareHover).toContain("requestAnimationFrame");
        expect(animatedList).toContain("maxAnimatedItems");
        expect(await readFile(resolve(componentRoot, "motion/ocean-animated-list.module.css"), "utf8")).toContain("forced-colors: active");
        expect(await readFile(resolve(componentRoot, "motion/ocean-reveal.tsx"), "utf8")).toContain("forced-colors: active");
        expect(await readFile(resolve(componentRoot, "motion/ocean-spotlight.tsx"), "utf8")).toContain("forced-colors: active");
        expect(await readFile(resolve(componentRoot, "motion/ocean-tilt.tsx"), "utf8")).toContain("forced-colors: active");
        expect(await readFile(resolve(componentRoot, "motion/ocean-magnetic.tsx"), "utf8")).toContain("forced-colors: active");
        expect(countUp).toContain("requestAnimationFrame");
        expect(countUp).toContain('new Intl.NumberFormat("zh-CN"');
        expect(countUp).toContain("prefers-reduced-transparency: reduce");
        expect(countUp).toContain("forced-colors: active");
        expect(logoLoop).toContain("aria-hidden");
        expect(rotatingText).toContain("prefers-reduced-motion: reduce");
        expect(rotatingText).toContain("forced-colors: active");
        expect(scrollExpand).toContain("scroll-driven");
    });

    it("keeps static cards to one border owner without inset highlight rims", async () => {
        const glassStyles = await readFile(resolve(process.cwd(), "src/app/styles/global-liquid-glass.css"), "utf8");

        expect(glassStyles).toContain("box-shadow: var(--ocean-glass-shadow);");
        expect(glassStyles).not.toContain("inset 0 1px 0 var(--ocean-glass-rim)");
        expect(glassStyles).not.toContain("inset 1px 0 0 var(--ocean-glass-rim)");
    });

    it("targets the Ant Design 6 modal container while retaining the legacy selector", async () => {
        const overlayStyles = await readFile(resolve(componentRoot, "overlays/ocean-overlays.module.css"), "utf8");

        expect(overlayStyles).toContain(".dialog.dialog :global(.ant-modal-container)");
        expect(overlayStyles).toContain(".dialog.dialog :global(.ant-modal-content)");
        expect(overlayStyles).toContain("prefers-reduced-transparency: reduce");
        expect(overlayStyles).toContain("forced-colors: active");
    });

    it("keeps product kits presentation-only at the import boundary", async () => {
        const patternFiles = [
            "patterns/ocean-asset-browser.tsx",
            "patterns/ocean-asset-picker.tsx",
            "patterns/ocean-media-browser.tsx",
            "patterns/ocean-prompt-card.tsx",
            "patterns/ocean-prompt-detail.tsx",
            "patterns/ocean-prompt-browser.tsx",
            "patterns/ocean-work-gallery.tsx",
            "patterns/ocean-admin-data-kit.tsx",
            "patterns/ocean-canvas-kit.tsx",
            "patterns/ocean-drama-kit.tsx",
            "patterns/ocean-auth-kit.tsx",
        ];
        const sources = await Promise.all(patternFiles.map((file) => readFile(resolve(componentRoot, file), "utf8")));

        for (const source of sources) {
            expect(source).not.toMatch(/from ["']@\/.*(?:store|api|service|router)/i);
            expect(source).not.toMatch(/\b(?:fetch|axios)\s*\(/i);
            expect(source).not.toContain("useRouter");
            expect(source).not.toContain("localStorage");
        }
    });
});
