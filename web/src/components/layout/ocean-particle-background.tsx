"use client";

import { type Ref } from "react";

import { OceanAmbientBackground, type OceanAmbientBackgroundProps } from "@/components/ocean";

/** @deprecated Use OceanAmbientBackground. Kept as a compatibility export for older shell consumers. */
export function OceanParticleBackground(props: Pick<OceanAmbientBackgroundProps, "canvasRef"> = {}) {
    return <OceanAmbientBackground {...props} />;
}

export type OceanParticleBackgroundProps = {
    canvasRef?: Ref<HTMLCanvasElement>;
};
