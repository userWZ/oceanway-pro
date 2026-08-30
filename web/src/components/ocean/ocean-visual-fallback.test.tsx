import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { OceanGlareHover } from "./motion/ocean-glare-hover";
import { OceanSpotlight } from "./motion/ocean-spotlight";

const componentRoot = resolve(process.cwd(), "src/components");

describe("Ocean visual fallback contracts", () => {
    it("declares an opaque material when neither backdrop-filter implementation is available", async () => {
        const source = await readFile(resolve(componentRoot, "ui/react-bits-glass-surface.module.css"), "utf8");

        expect(source).toContain("@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))");
        expect(source).toContain("background: var(--ocean-glass-solid, var(--ocean-air-surface-strong));");
        expect(source).toContain("background-image: none;");
        expect(source).toContain("@supports not (backdrop-filter: blur(1px))");
        expect(source).toContain("@supports not (-webkit-backdrop-filter: blur(1px))");
        expect(source).toContain("backdrop-filter: none;");
        expect(source).toContain("-webkit-backdrop-filter: none;");
    });

    it("keeps standard and WebKit blur declarations in separate feature queries", async () => {
        const [globalSource, surfaceSource] = await Promise.all([readFile(resolve(process.cwd(), "src/app/styles/global-liquid-glass.css"), "utf8"), readFile(resolve(componentRoot, "ui/react-bits-glass-surface.module.css"), "utf8")]);

        for (const source of [globalSource, surfaceSource]) {
            expect(source).toContain("@supports (backdrop-filter: blur(1px))");
            expect(source).toContain("@supports (-webkit-backdrop-filter: blur(1px))");
            expect(source).not.toMatch(/backdrop-filter:[^;{}]+;\s*-webkit-backdrop-filter:/);
        }
    });

    it("marks disabled spotlight and glare adapters so CSS cannot re-enable pseudo effects", async () => {
        const [spotlightStyles, glareStyles] = await Promise.all([readFile(resolve(componentRoot, "ocean/motion/ocean-spotlight.module.css"), "utf8"), readFile(resolve(componentRoot, "ocean/motion/ocean-glare-hover.module.css"), "utf8")]);
        const markup = renderToStaticMarkup(
            <div>
                <OceanSpotlight disabled>聚光</OceanSpotlight>
                <OceanGlareHover disabled>高光</OceanGlareHover>
            </div>,
        );

        expect(markup.match(/data-ocean-effect-disabled="true"/g)).toHaveLength(2);
        expect(spotlightStyles).toContain('.root[data-ocean-effect-disabled="true"]::before');
        expect(spotlightStyles).toContain('.root[data-ocean-effect-disabled="true"]:hover::before');
        expect(spotlightStyles).toContain('.root[data-ocean-effect-disabled="true"]:focus-within::before');
        expect(glareStyles).toContain('.root[data-ocean-effect-disabled="true"]::after');
        expect(glareStyles).toContain('.root[data-ocean-effect-disabled="true"]:hover::after');
        expect(glareStyles).toContain('.root[data-ocean-effect-disabled="true"]:focus-within::after');
        for (const source of [spotlightStyles, glareStyles]) {
            expect(source).toContain('[data-ocean-effect-disabled="true"]');
            expect(source).toContain("display: none;");
        }
        expect(spotlightStyles).toContain("@media (forced-colors: active)");
        expect(glareStyles).toContain("@media (forced-colors: active)");
    });

    it("preserves positioned children such as the canvas surface", async () => {
        const source = await readFile(resolve(componentRoot, "ocean/motion/ocean-spotlight.module.css"), "utf8");

        expect(source).toContain("isolation: isolate;");
        expect(source).toContain("z-index: -1;");
        expect(source).not.toContain(".root > *");
    });
});
