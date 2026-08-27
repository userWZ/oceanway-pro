"use client";

import { forwardRef, useEffect, useRef, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from "react";

import { oceanGlassCssVariables, oceanGlassElasticityShift, resolveOceanGlassMaterial, toReactBitsGlassSurfaceProps, type OceanGlassMaterial } from "@/components/layout/ocean-liquid-glass-material";
import { ReactBitsGlassSurface, type ReactBitsGlassSurfaceProps } from "@/components/ui/react-bits-glass-surface";
import { cn } from "@/lib/utils";

const SPRING = 0.18;
const EPSILON = 0.01;
const SETTLE_THRESHOLD = 0.04;

export type OceanGlassSurfaceProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "className" | "style"> & {
    children?: ReactNode;
    material?: Partial<OceanGlassMaterial>;
    surfaceId?: string;
    /**
     * Opt into the copied React Bits SVG channel split. Keep this off for
     * large/shared surfaces: the CSS material is the stable cross-browser
     * baseline and avoids a visible colour fringe around neutral UI.
     */
    enableDistortion?: boolean;
    width?: ReactBitsGlassSurfaceProps["width"];
    height?: ReactBitsGlassSurfaceProps["height"];
    borderRadius?: ReactBitsGlassSurfaceProps["borderRadius"];
    className?: string;
    style?: CSSProperties;
};

/**
 * OceanWay's primary active glass surface. It keeps React Bits' renderer
 * contract behind the Ocean Air material adapter and adds optional pointer
 * elasticity without coupling pages to SVG or filter details.
 */
export const OceanGlassSurface = forwardRef<HTMLDivElement, OceanGlassSurfaceProps>(function OceanGlassSurface(
    { children, className, material, surfaceId = "surface", enableDistortion = false, width, height, borderRadius = 30, style, ...props },
    forwardedRef,
) {
    const resolvedMaterial = resolveOceanGlassMaterial(material);
    const surfaceRef = useRef<HTMLDivElement>(null);
    const surfaceWidth = width ?? style?.width ?? "100%";
    const surfaceHeight = height ?? style?.height ?? "auto";

    useEffect(() => {
        const element = surfaceRef.current;
        if (!element) return;

        element.style.setProperty("--ocean-glass-elastic-x", "0px");
        element.style.setProperty("--ocean-glass-elastic-y", "0px");
        if (resolvedMaterial.elasticity <= 0) return;

        const getPreference = (query: string) => (typeof window.matchMedia === "function" ? window.matchMedia(query) : { matches: false, addEventListener: undefined, removeEventListener: undefined });
        const motionQuery = getPreference("(prefers-reduced-motion: reduce)");
        const transparencyQuery = getPreference("(prefers-reduced-transparency: reduce)");
        let frame = 0;
        let currentX = 0;
        let currentY = 0;
        let targetX = 0;
        let targetY = 0;

        const animate = () => {
            frame = 0;
            const nextX = currentX + (targetX - currentX) * SPRING;
            const nextY = currentY + (targetY - currentY) * SPRING;
            currentX = targetX === 0 && Math.abs(nextX) < SETTLE_THRESHOLD ? 0 : nextX;
            currentY = targetY === 0 && Math.abs(nextY) < SETTLE_THRESHOLD ? 0 : nextY;
            element.style.setProperty("--ocean-glass-elastic-x", `${currentX.toFixed(3)}px`);
            element.style.setProperty("--ocean-glass-elastic-y", `${currentY.toFixed(3)}px`);
            if (Math.abs(currentX - targetX) > EPSILON || Math.abs(currentY - targetY) > EPSILON) frame = window.requestAnimationFrame(animate);
        };

        const setTarget = (x: number, y: number) => {
            targetX = x;
            targetY = y;
            if (!frame) frame = window.requestAnimationFrame(animate);
        };
        const reset = () => setTarget(0, 0);
        const handlePointerMove = (event: PointerEvent) => {
            if ((event.pointerType && event.pointerType !== "mouse" && event.pointerType !== "pen") || motionQuery.matches || transparencyQuery.matches || document.hidden) {
                reset();
                return;
            }
            const bounds = element.getBoundingClientRect();
            const maxShift = oceanGlassElasticityShift(resolvedMaterial.elasticity);
            const localX = (event.clientX - (bounds.left + bounds.width / 2)) / Math.max(bounds.width / 2, 1);
            const localY = (event.clientY - (bounds.top + bounds.height / 2)) / Math.max(bounds.height / 2, 1);
            setTarget(Math.max(-1, Math.min(1, localX)) * maxShift, Math.max(-1, Math.min(1, localY)) * maxShift);
        };

        element.addEventListener("pointermove", handlePointerMove, { passive: true });
        element.addEventListener("pointerleave", reset, { passive: true });
        element.addEventListener("pointercancel", reset, { passive: true });
        window.addEventListener("blur", reset, { passive: true });
        document.addEventListener("visibilitychange", reset);
        motionQuery.addEventListener?.("change", reset);
        transparencyQuery.addEventListener?.("change", reset);

        return () => {
            if (frame) window.cancelAnimationFrame(frame);
            element.removeEventListener("pointermove", handlePointerMove);
            element.removeEventListener("pointerleave", reset);
            element.removeEventListener("pointercancel", reset);
            window.removeEventListener("blur", reset);
            document.removeEventListener("visibilitychange", reset);
            motionQuery.removeEventListener?.("change", reset);
            transparencyQuery.removeEventListener?.("change", reset);
            element.style.setProperty("--ocean-glass-elastic-x", "0px");
            element.style.setProperty("--ocean-glass-elastic-y", "0px");
        };
    }, [resolvedMaterial.elasticity]);

    const setSurfaceRef = (node: HTMLDivElement | null) => {
        surfaceRef.current = node;
        assignRef(forwardedRef, node);
    };

    return (
        <ReactBitsGlassSurface
            {...props}
            width={surfaceWidth}
            height={surfaceHeight}
            borderRadius={borderRadius}
            enableSvgDistortion={enableDistortion}
            {...toReactBitsGlassSurfaceProps(resolvedMaterial)}
            ref={setSurfaceRef}
            className={cn("ocean-glass-surface", className)}
            style={{ ...oceanGlassCssVariables(resolvedMaterial), ...style }}
            data-ocean-glass-surface={surfaceId}
            data-ocean-glass-renderer="react-bits"
            data-ocean-glass-distortion={enableDistortion ? "svg" : "css"}
            data-ocean-glass-blur-amount={resolvedMaterial.blurAmount}
            data-ocean-glass-saturation={resolvedMaterial.saturation}
            data-ocean-glass-chromatic-aberration={resolvedMaterial.chromaticAberration}
            data-ocean-glass-elasticity={resolvedMaterial.elasticity}
        >
            {children}
        </ReactBitsGlassSurface>
    );
});

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
    if (typeof ref === "function") ref(value);
    else if (ref) ref.current = value;
}
