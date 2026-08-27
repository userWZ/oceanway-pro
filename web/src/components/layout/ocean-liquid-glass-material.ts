/**
 * Product-level controls for the OceanWay glass material. The values are
 * renderer-neutral so the home surface can use the vendored React Bits
 * GlassSurface implementation without coupling the rest of the UI to SVG or
 * WebGL internals.
 */
export type OceanGlassMaterial = {
    /** Normalized backdrop softness, 0..1. */
    blurAmount: number;
    /** Backdrop saturation in percent. 100 means unchanged. */
    saturation: number;
    /** Normalized edge RGB separation, 0..1. */
    chromaticAberration: number;
    /** Normalized pointer response, 0..1. Motion is opt-in per surface. */
    elasticity: number;
};

export const OCEAN_GLASS_MATERIAL_DEFAULTS = Object.freeze({
    // 0.55 resolves to a visible 34px CSS blur without turning the panel
    // into a milky slab. The lower tint keeps the animated field readable.
    blurAmount: 0.55,
    saturation: 112,
    chromaticAberration: 0.12,
    elasticity: 0,
} satisfies OceanGlassMaterial);

const CSS_BLUR_BASE = 8;
const CSS_BLUR_RANGE = 48;
const ELASTICITY_MAX_SHIFT = 8;

function finiteOr(value: number | undefined, fallback: number) {
    return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function clamp(value: number, min: number, max: number) {
    return Math.min(max, Math.max(min, value));
}

export function resolveOceanGlassMaterial(overrides: Partial<OceanGlassMaterial> = {}): OceanGlassMaterial {
    return {
        blurAmount: clamp(finiteOr(overrides.blurAmount, OCEAN_GLASS_MATERIAL_DEFAULTS.blurAmount), 0, 1),
        saturation: clamp(finiteOr(overrides.saturation, OCEAN_GLASS_MATERIAL_DEFAULTS.saturation), 0, 200),
        chromaticAberration: clamp(finiteOr(overrides.chromaticAberration, OCEAN_GLASS_MATERIAL_DEFAULTS.chromaticAberration), 0, 1),
        elasticity: clamp(finiteOr(overrides.elasticity, OCEAN_GLASS_MATERIAL_DEFAULTS.elasticity), 0, 1),
    };
}

/** Map product controls to the copied React Bits GlassSurface API. */
export function toReactBitsGlassSurfaceProps(overrides: Partial<OceanGlassMaterial> = {}) {
    const material = resolveOceanGlassMaterial(overrides);
    return {
        blur: oceanGlassBlurPx(material.blurAmount),
        saturation: material.saturation / 100,
        // React Bits separates the RGB channels with SVG displacement maps.
        // Keep the split restrained so the light surface stays macOS-like.
        distortionScale: material.chromaticAberration ? -18 * material.chromaticAberration : 0,
        redOffset: 0,
        greenOffset: 1.5 * material.chromaticAberration,
        blueOffset: 3 * material.chromaticAberration,
        // Keep the Agent translucent enough for the animated field to remain
        // visible. Static cards intentionally use the denser CSS material.
        backgroundOpacity: Number((0.035 + material.blurAmount * 0.08).toFixed(3)),
    };
}

/** CSS fallback blur equivalent for the normalized product control. */
export function oceanGlassBlurPx(blurAmount: number) {
    return Math.round(CSS_BLUR_BASE + clamp(blurAmount, 0, 1) * CSS_BLUR_RANGE);
}

/** Maximum visual shift used by the pointer spring, in CSS pixels. */
export function oceanGlassElasticityShift(elasticity: number) {
    return ELASTICITY_MAX_SHIFT * clamp(elasticity, 0, 1);
}

export function oceanGlassCssVariables(overrides: Partial<OceanGlassMaterial> = {}) {
    const material = resolveOceanGlassMaterial(overrides);
    return {
        "--ocean-glass-blur": `${oceanGlassBlurPx(material.blurAmount)}px`,
        "--ocean-glass-blur-amount": String(material.blurAmount),
        "--ocean-glass-saturation": `${material.saturation}%`,
        "--ocean-glass-chromatic-aberration": String(material.chromaticAberration),
        "--ocean-glass-elasticity": String(material.elasticity),
    } as Record<`--${string}`, string>;
}
