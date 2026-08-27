"use client";

import { useCallback, useEffect, useRef, type HTMLAttributes, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

import styles from "./ocean-spotlight.module.css";

export type OceanSpotlightProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: ReactNode;
    spotlightColor?: string;
    radius?: number;
    intensity?: number;
    disabled?: boolean;
};

/**
 * OceanWay adapter for React Bits SpotlightCard. It only writes CSS custom
 * properties during pointer movement, so the card tree never re-renders.
 */
export function OceanSpotlight({ children, className, spotlightColor = "var(--ocean-air-spotlight)", radius = 260, intensity = 0.8, disabled = false, onPointerEnter, onPointerMove, onPointerLeave, onPointerCancel, ...props }: OceanSpotlightProps) {
    const elementRef = useRef<HTMLDivElement>(null);
    const boundsRef = useRef<DOMRect | null>(null);
    const pointerRef = useRef({ x: 0, y: 0 });
    const frameRef = useRef(0);
    const reducedRef = useRef(false);
    const safeRadius = Number.isFinite(radius) ? Math.max(80, Math.min(720, radius)) : 260;
    const safeIntensity = Number.isFinite(intensity) ? Math.max(0, Math.min(1, intensity)) : 0.8;

    const reset = useCallback(() => {
        if (frameRef.current) {
            window.cancelAnimationFrame(frameRef.current);
            frameRef.current = 0;
        }
        pointerRef.current = { x: 0, y: 0 };
        boundsRef.current = null;
        const element = elementRef.current;
        element?.style.setProperty("--ocean-spotlight-x", "50%");
        element?.style.setProperty("--ocean-spotlight-y", "50%");
    }, []);

    useEffect(() => {
        const element = elementRef.current;
        if (!element) return;
        const resizeObserver =
            typeof ResizeObserver === "function"
                ? new ResizeObserver(() => {
                      boundsRef.current = element.getBoundingClientRect();
                  })
                : null;
        resizeObserver?.observe(element);
        window.addEventListener("blur", reset);
        document.addEventListener("visibilitychange", reset);
        return () => {
            resizeObserver?.disconnect();
            window.removeEventListener("blur", reset);
            document.removeEventListener("visibilitychange", reset);
            reset();
        };
    }, [reset]);

    useEffect(() => {
        if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
        const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
        const transparencyQuery = window.matchMedia("(prefers-reduced-transparency: reduce)");
        const forcedColorsQuery = window.matchMedia("(forced-colors: active)");
        const sync = () => {
            reducedRef.current = motionQuery.matches || transparencyQuery.matches || forcedColorsQuery.matches;
            if (reducedRef.current) {
                reset();
            }
        };
        sync();
        motionQuery.addEventListener?.("change", sync);
        transparencyQuery.addEventListener?.("change", sync);
        forcedColorsQuery.addEventListener?.("change", sync);
        return () => {
            motionQuery.removeEventListener?.("change", sync);
            transparencyQuery.removeEventListener?.("change", sync);
            forcedColorsQuery.removeEventListener?.("change", sync);
        };
    }, [reset]);

    useEffect(() => {
        if (disabled) reset();
    }, [disabled, reset]);

    const schedulePosition = () => {
        if (frameRef.current) return;
        frameRef.current = window.requestAnimationFrame(() => {
            frameRef.current = 0;
            const element = elementRef.current;
            if (!element) return;
            element.style.setProperty("--ocean-spotlight-x", `${pointerRef.current.x}px`);
            element.style.setProperty("--ocean-spotlight-y", `${pointerRef.current.y}px`);
        });
    };

    const handlePointerEnter = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (!boundsRef.current) boundsRef.current = elementRef.current?.getBoundingClientRect() || null;
        onPointerEnter?.(event);
    };

    const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (!disabled && !reducedRef.current && (!event.pointerType || event.pointerType === "mouse" || event.pointerType === "pen")) {
            const element = elementRef.current;
            if (element) {
                const bounds = boundsRef.current || element.getBoundingClientRect();
                boundsRef.current = bounds;
                pointerRef.current = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
                schedulePosition();
            }
        }
        onPointerMove?.(event);
    };

    const handlePointerLeave = (event: ReactPointerEvent<HTMLDivElement>) => {
        reset();
        onPointerLeave?.(event);
    };

    const handlePointerCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
        reset();
        onPointerCancel?.(event);
    };

    return (
        <div
            {...props}
            ref={elementRef}
            className={[styles.root, className].filter(Boolean).join(" ")}
            style={
                {
                    ...props.style,
                    "--ocean-spotlight-color": spotlightColor,
                    "--ocean-spotlight-radius": `${safeRadius}px`,
                    "--ocean-spotlight-opacity": String(safeIntensity),
                } as React.CSSProperties
            }
            data-ocean-motion="spotlight"
            data-ocean-effect-disabled={disabled ? "true" : "false"}
            onPointerEnter={handlePointerEnter}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            onPointerCancel={handlePointerCancel}
        >
            {children}
        </div>
    );
}
