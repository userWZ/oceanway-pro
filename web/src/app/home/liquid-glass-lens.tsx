"use client";

import { LiquidGlass, type LiquidGlassProps } from "simple-liquid-glass";

type LiquidGlassLensProps = LiquidGlassProps;

/**
 * Shared focal-surface material for the Agent workspace.
 *
 * `simple-liquid-glass` is SSR-safe and wraps a normal DOM surface, so the
 * existing layout and controls remain selectable and interactive. Its SVG
 * displacement path is enabled automatically on Chromium and falls back to
 * a polished frost/tint treatment on Safari, Firefox and reduced-capability
 * devices.
 */
export function LiquidGlassLens({ children, className, ...props }: LiquidGlassLensProps) {
    return (
        <LiquidGlass
            {...props}
            className={className}
            mode="preset"
            scale={-42}
            radius={32}
            border={0.06}
            blur={10}
            saturation={135}
            dispersion={24}
            aberrationIntensity={0.65}
            frost={0.08}
            glassColor="rgba(255, 255, 255, 0.18)"
            borderColor="rgba(255, 255, 255, 0.58)"
            lens="rim"
            lensStrength={0.8}
            liquid="flow"
            liquidSpeed={0.7}
            liquidScale={9}
            quality="low"
            autodetectquality
            effectMode="auto"
            mobileFallback="css-only"
            style={{ height: "100%", width: "100%", ...props.style }}
        >
            {children}
        </LiquidGlass>
    );
}
