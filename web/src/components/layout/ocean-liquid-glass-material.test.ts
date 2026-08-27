import { describe, expect, it } from "vitest";

import { oceanGlassBlurPx, oceanGlassCssVariables, oceanGlassElasticityShift, resolveOceanGlassMaterial, toReactBitsGlassSurfaceProps } from "./ocean-liquid-glass-material";

describe("Ocean Glass material controls", () => {
    it("clamps product controls and keeps the defaults deterministic", () => {
        expect(resolveOceanGlassMaterial({ blurAmount: -1, saturation: 240, chromaticAberration: 2, elasticity: -0.4 })).toEqual({
            blurAmount: 0,
            saturation: 200,
            chromaticAberration: 1,
            elasticity: 0,
        });
    });

    it("maps product controls to the React Bits surface contract", () => {
        expect(toReactBitsGlassSurfaceProps({ blurAmount: 0, saturation: 100, chromaticAberration: 0 })).toEqual({
            blur: 8,
            saturation: 1,
            distortionScale: 0,
            redOffset: 0,
            greenOffset: 0,
            blueOffset: 0,
            backgroundOpacity: 0.035,
        });
        expect(toReactBitsGlassSurfaceProps({ blurAmount: 0.5, saturation: 110, chromaticAberration: 0.5 })).toEqual({
            blur: 32,
            saturation: 1.1,
            distortionScale: -9,
            redOffset: 0,
            greenOffset: 0.75,
            blueOffset: 1.5,
            backgroundOpacity: 0.075,
        });
    });

    it("keeps CSS fallback values aligned with the product controls", () => {
        expect(oceanGlassBlurPx(0)).toBe(8);
        expect(oceanGlassBlurPx(1)).toBe(56);
        expect(oceanGlassElasticityShift(0.15)).toBeCloseTo(1.2);
        expect(oceanGlassCssVariables({ blurAmount: 0.25, saturation: 110, chromaticAberration: 0.4, elasticity: 0.2 })).toEqual({
            "--ocean-glass-blur": "20px",
            "--ocean-glass-blur-amount": "0.25",
            "--ocean-glass-saturation": "110%",
            "--ocean-glass-chromatic-aberration": "0.4",
            "--ocean-glass-elasticity": "0.2",
        });
    });
});
