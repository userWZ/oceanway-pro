"use client";

import { OceanGlassCard, type OceanGlassCardProps } from "@/components/ocean";

/** Compatibility surface: delegates to the existing Ocean/React Bits glass implementation. */
export type SurfaceProps = OceanGlassCardProps;

export function Surface(props: SurfaceProps) {
    return <OceanGlassCard {...props} />;
}

export const GlassSurface = Surface;
