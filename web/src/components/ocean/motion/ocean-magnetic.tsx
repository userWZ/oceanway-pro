"use client";

import { useCallback, useEffect, useRef, type HTMLAttributes, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

import styles from "./ocean-magnetic.module.css";

export type OceanMagneticProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: ReactNode;
    strength?: number;
    disabled?: boolean;
};

export function OceanMagnetic({ children, className, strength = 0.08, disabled = false, onPointerEnter, onPointerMove, onPointerLeave, onPointerCancel, ...props }: OceanMagneticProps) {
    const elementRef = useRef<HTMLDivElement>(null);
    const boundsRef = useRef<DOMRect | null>(null);
    const targetRef = useRef({ x: 0, y: 0 });
    const frameRef = useRef(0);
    const reducedRef = useRef(false);
    const safeStrength = Number.isFinite(strength) ? Math.max(0, Math.min(0.24, strength)) : 0.08;

    const reset = useCallback(() => {
        targetRef.current = { x: 0, y: 0 };
        if (frameRef.current) {
            window.cancelAnimationFrame(frameRef.current);
            frameRef.current = 0;
        }
        const element = elementRef.current;
        element?.style.setProperty("--ocean-magnetic-x", "0px");
        element?.style.setProperty("--ocean-magnetic-y", "0px");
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
            element.style.setProperty("--ocean-magnetic-x", `${targetRef.current.x.toFixed(2)}px`);
            element.style.setProperty("--ocean-magnetic-y", `${targetRef.current.y.toFixed(2)}px`);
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
                targetRef.current = {
                    x: (event.clientX - (bounds.left + bounds.width / 2)) * safeStrength,
                    y: (event.clientY - (bounds.top + bounds.height / 2)) * safeStrength,
                };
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
            data-ocean-motion="magnetic"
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
