"use client";

import { useCallback, useEffect, useRef, type CSSProperties, type HTMLAttributes, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

import styles from "./ocean-glare-hover.module.css";

export type OceanGlareHoverProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: ReactNode;
    intensity?: number;
    color?: string;
    disabled?: boolean;
};

/** Small media-only sheen inspired by React Bits GlareHover; it owns no border or shadow. */
export function OceanGlareHover({ children, intensity = 0.16, color = "var(--ocean-air-on-primary)", disabled = false, className, style, onPointerMove, onPointerLeave, onPointerCancel, ...props }: OceanGlareHoverProps) {
    const elementRef = useRef<HTMLDivElement>(null);
    const frameRef = useRef(0);
    const pointRef = useRef({ x: 50, y: 50 });
    const reducedRef = useRef(false);

    useEffect(() => {
        if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
        const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
        const transparencyQuery = window.matchMedia("(prefers-reduced-transparency: reduce)");
        const forcedColorsQuery = window.matchMedia("(forced-colors: active)");
        const sync = () => {
            reducedRef.current = motionQuery.matches || transparencyQuery.matches || forcedColorsQuery.matches;
        };
        sync();
        motionQuery.addEventListener?.("change", sync);
        transparencyQuery.addEventListener?.("change", sync);
        forcedColorsQuery.addEventListener?.("change", sync);
        return () => {
            motionQuery.removeEventListener?.("change", sync);
            transparencyQuery.removeEventListener?.("change", sync);
            forcedColorsQuery.removeEventListener?.("change", sync);
            if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
        };
    }, []);

    const schedule = () => {
        if (frameRef.current) return;
        frameRef.current = window.requestAnimationFrame(() => {
            frameRef.current = 0;
            const element = elementRef.current;
            if (!element) return;
            element.style.setProperty("--ocean-glare-x", `${pointRef.current.x}%`);
            element.style.setProperty("--ocean-glare-y", `${pointRef.current.y}%`);
        });
    };

    const reset = useCallback(() => {
        if (frameRef.current) {
            window.cancelAnimationFrame(frameRef.current);
            frameRef.current = 0;
        }
        pointRef.current = { x: 50, y: 50 };
        elementRef.current?.style.setProperty("--ocean-glare-x", "50%");
        elementRef.current?.style.setProperty("--ocean-glare-y", "50%");
    }, []);

    const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (!disabled && !reducedRef.current && (event.pointerType === "mouse" || event.pointerType === "pen" || !event.pointerType)) {
            const bounds = event.currentTarget.getBoundingClientRect();
            pointRef.current = {
                x: ((event.clientX - bounds.left) / Math.max(bounds.width, 1)) * 100,
                y: ((event.clientY - bounds.top) / Math.max(bounds.height, 1)) * 100,
            };
            schedule();
        }
        onPointerMove?.(event);
    };

    const handlePointerLeave = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (frameRef.current) {
            window.cancelAnimationFrame(frameRef.current);
            frameRef.current = 0;
        }
        pointRef.current = { x: 50, y: 50 };
        elementRef.current?.style.setProperty("--ocean-glare-x", "50%");
        elementRef.current?.style.setProperty("--ocean-glare-y", "50%");
        onPointerLeave?.(event);
    };

    const handlePointerCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
        reset();
        onPointerCancel?.(event);
    };

    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState !== "visible") reset();
        };
        document.addEventListener("visibilitychange", handleVisibilityChange);
        return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
    }, [reset]);

    return (
        <div
            {...props}
            ref={elementRef}
            className={[styles.root, className].filter(Boolean).join(" ")}
            style={{ ...style, "--ocean-glare-opacity": String(Math.max(0, Math.min(0.35, intensity))), "--ocean-glare-color": color } as CSSProperties}
            data-ocean-motion="glare-hover"
            data-ocean-effect-disabled={disabled ? "true" : "false"}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            onPointerCancel={handlePointerCancel}
        >
            {children}
        </div>
    );
}
