import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { OceanFoundationLab } from "@/components/ocean";

describe("component showcase", () => {
    it("keeps the live material controls and reusable kit examples on one page", async () => {
        const [source, catalog] = await Promise.all([readFile(resolve(process.cwd(), "src/app/components/component-showcase.tsx"), "utf8"), readFile(resolve(process.cwd(), "src/app/components/component-catalog.tsx"), "utf8")]);

        expect(source).toContain('data-ocean-showcase="true"');
        expect(source).toContain("blurAmount");
        expect(source).toContain("saturation");
        expect(source).toContain("chromaticAberration");
        expect(source).toContain("elasticity");
        expect(source).toContain("OceanAgentComposer");
        expect(source).toContain("OceanSwitch");
        expect(source).toContain("OceanRangeField");
        expect(source).not.toContain("<OceanAmbientBackground");
        expect(source).toContain("OceanSpotlight");
        expect(source).toContain("OceanTilt");
        expect(source).toContain("OceanMagnetic");
        expect(source).toContain("OceanReveal");
        expect(source).toContain("OceanShinyText");
        expect(source).toContain("OceanCountUp");
        expect(source).toContain("OceanGradientText");
        expect(source).toContain("OceanLogoLoop");
        expect(source).toContain("OceanRotatingText");
        expect(source).toContain('aria-label="重播动效"');
        for (const kit of ["OceanAssetPicker", "OceanWorkGallery", "OceanAdminTable", "OceanCanvasKit", "OceanDramaEditor", "OceanAuthKit", "OceanInstallWizardKit"]) {
            expect(catalog).toContain(kit);
        }
    });

    it("gives every source-catalog entry a non-functional visual contract preview", async () => {
        const source = await readFile(resolve(process.cwd(), "src/app/components/component-catalog.tsx"), "utf8");

        expect(source).toContain("data-component-preview={kind}");
        expect(source).toContain("<CatalogPreview kind={previewKind} />");
        expect(source).toContain("getCatalogPreviewKind(entry)");
        expect(source).toContain('if (entry.readiness === "legacy") return "legacy"');
        expect(source).toContain('if (entry.readiness === "planned") return "planned"');
        expect(source).toContain('if (entry.readiness === "controller") return "controller"');
        expect(source).toContain('if (entry.layer === "motion") return "motion"');
        expect(source).toContain('if (entry.layer === "pattern") return "pattern"');
        expect(source).toContain('if (entry.layer === "foundation") return "foundation"');
        expect(source).toContain('return "domain"');
    });

    it("mounts every lightweight motion adapter in the foundation lab", () => {
        const markup = renderToStaticMarkup(createElement(OceanFoundationLab));

        for (const motion of ["blur-text", "click-spark", "dia-text-reveal", "glare-hover", "animated-list", "count-up", "gradient-text", "gradual-blur", "logo-loop", "pixel-swap", "rotating-text", "scroll-expand"]) {
            expect(markup).toContain(`data-ocean-motion="${motion}"`);
        }
        expect(markup).toContain('data-ocean-motion="dia-text-reveal"');
        expect(markup).toContain('aria-label="重播动效"');
        expect(markup).toContain('data-ocean-candidate-preview="true"');
        expect(markup).toContain("SlicedWaves");
        for (const atom of ["notice", "tooltip", "switch", "checkbox"]) {
            expect(markup).toContain(`data-ocean-component="${atom}"`);
        }
        for (const control of ["range-field", "segmented-control", "pagination", "video-quality-field", "suggested-positive-integer-field", "positive-number-field"]) {
            expect(markup).toContain(`data-ocean-component="${control}"`);
        }
    });
});
