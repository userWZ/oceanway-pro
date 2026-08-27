"use client";

import { useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";

import styles from "./ocean-reveal.module.css";

export type OceanRevealProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: ReactNode;
    delay?: number;
    distance?: number;
    axis?: "x" | "y";
    scale?: number;
    threshold?: number;
    once?: boolean;
    disabled?: boolean;
};

/** Lightweight IntersectionObserver equivalent of React Bits AnimatedContent. */
export function OceanReveal({ children, className, delay = 0, distance = 18, axis = "y", scale = 0.985, threshold = 0.12, once = true, disabled = false, ...props }: OceanRevealProps) {
    const elementRef = useRef<HTMLDivElement>(null);
    // Keep content visible until the client has confirmed that an observer is
    // available. This prevents a no-JS/old-browser page from shipping hidden
    // content while still allowing the normal progressive reveal after mount.
    const [ready, setReady] = useState(false);
    const [visible, setVisible] = useState(disabled);

    useEffect(() => {
        setReady(true);
        if (disabled) {
            setVisible(true);
            return;
        }
        const getPreference = (query: string) => (typeof window.matchMedia === "function" ? window.matchMedia(query) : { matches: false });
        const reducedMotion = getPreference("(prefers-reduced-motion: reduce)");
        const reducedTransparency = getPreference("(prefers-reduced-transparency: reduce)");
        const forcedColors = getPreference("(forced-colors: active)");
        if (reducedMotion.matches || reducedTransparency.matches || forcedColors.matches || typeof IntersectionObserver === "undefined") {
            setVisible(true);
            return;
        }
        const element = elementRef.current;
        if (!element) return;
        setVisible(false);
        const safeThreshold = Number.isFinite(threshold) ? Math.min(1, Math.max(0, threshold)) : 0.12;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setVisible(true);
                    if (once) observer.disconnect();
                } else if (!once) {
                    setVisible(false);
                }
            },
            { threshold: safeThreshold },
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, [disabled, once, threshold]);

    const safeDistance = Number.isFinite(distance) ? Math.max(0, Math.min(160, distance)) : 18;
    const safeScale = Number.isFinite(scale) ? Math.max(0.82, Math.min(1.08, scale)) : 0.985;
    const safeDelay = Number.isFinite(delay) ? Math.max(0, Math.min(2400, delay)) : 0;
    const safeAxis = axis === "x" ? "x" : "y";
    const style = {
        ...props.style,
        "--ocean-reveal-distance": `${safeDistance}px`,
        "--ocean-reveal-scale": String(safeScale),
        "--ocean-reveal-delay": `${safeDelay}ms`,
        "--ocean-reveal-axis": safeAxis,
    } as CSSProperties;

    return (
        <div
            {...props}
            ref={elementRef}
            className={[styles.root, visible ? styles.visible : undefined, className].filter(Boolean).join(" ")}
            style={style}
            data-ocean-motion="reveal"
            data-ocean-reveal-axis={safeAxis}
            data-ocean-reveal-ready={ready ? "true" : "false"}
            data-ocean-reveal-state={visible ? "visible" : "pending"}
        >
            {children}
        </div>
    );
}
