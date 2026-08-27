"use client";

import { useCallback, useEffect, useRef, type HTMLAttributes, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

import styles from "./ocean-tilt.module.css";

export type OceanTiltProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: ReactNode;
    maxTilt?: number;
    scale?: number;
    perspective?: number;
    disabled?: boolean;
};

/** Pointer-only, low-amplitude TiltedCard adapter for media previews. */
export function OceanTilt({ children, className, maxTilt = 3.5, scale = 1.018, perspective = 900, disabled = false, onPointerEnter, onPointerMove, onPointerLeave, onPointerCancel, ...props }: OceanTiltProps) {
    const elementRef = useRef<HTMLDivElement>(null);
    const boundsRef = useRef<DOMRect | null>(null);
    const targetRef = useRef({ x: 0, y: 0, scale: 1 });
    const frameRef = useRef(0);
    const reducedRef = useRef(false);
    const safeMaxTilt = Number.isFinite(maxTilt) ? Math.max(0, Math.min(12, maxTilt)) : 3.5;
    const safeScale = Number.isFinite(scale) ? Math.max(1, Math.min(1.08, scale)) : 1.018;
    const safePerspective = Number.isFinite(perspective) ? Math.max(400, Math.min(2400, perspective)) : 900;

    const reset = useCallback(() => {
        targetRef.current = { x: 0, y: 0, scale: 1 };
        if (frameRef.current) {
            window.cancelAnimationFrame(frameRef.current);
            frameRef.current = 0;
        }
        const element = elementRef.current;
        element?.style.setProperty("--ocean-tilt-x", "0deg");
        element?.style.setProperty("--ocean-tilt-y", "0deg");
        element?.style.setProperty("--ocean-tilt-scale", "1");
        boundsRef.current = null;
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
            element.style.setProperty("--ocean-tilt-x", `${targetRef.current.x.toFixed(2)}deg`);
            element.style.setProperty("--ocean-tilt-y", `${targetRef.current.y.toFixed(2)}deg`);
            element.style.setProperty("--ocean-tilt-scale", String(targetRef.current.scale));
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
                const x = (event.clientX - bounds.left) / Math.max(bounds.width, 1) - 0.5;
                const y = (event.clientY - bounds.top) / Math.max(bounds.height, 1) - 0.5;
                targetRef.current = { x: -y * safeMaxTilt, y: x * safeMaxTilt, scale: safeScale };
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
            style={{ ...props.style, "--ocean-tilt-perspective": `${safePerspective}px` } as React.CSSProperties}
            data-ocean-motion="tilt"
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
