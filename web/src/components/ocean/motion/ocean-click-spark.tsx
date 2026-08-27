"use client";

import { useEffect, useRef, type HTMLAttributes, type ReactNode, type MouseEvent } from "react";

import styles from "./ocean-click-spark.module.css";

export type OceanClickSparkProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: ReactNode;
    sparkColor?: string;
    sparkSize?: number;
    sparkRadius?: number;
    sparkCount?: number;
    duration?: number;
    disabled?: boolean;
};

/** Event-driven ClickSpark adaptation; unlike the upstream demo it has no idle RAF loop. */
export function OceanClickSpark({ children, className, sparkColor = "var(--ocean-air-primary)", sparkSize = 8, sparkRadius = 18, sparkCount = 6, duration = 420, disabled = false, onClick, ...props }: OceanClickSparkProps) {
    const layerRef = useRef<HTMLSpanElement>(null);
    const timersRef = useRef<Set<number>>(new Set());

    useEffect(
        () => () => {
            timersRef.current.forEach((timer) => window.clearTimeout(timer));
            timersRef.current.clear();
        },
        [],
    );

    const handleClick = (event: MouseEvent<HTMLDivElement>) => {
        onClick?.(event);
        const reducedVisuals = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce), (prefers-reduced-transparency: reduce), (forced-colors: active)").matches;
        if (disabled || event.defaultPrevented || reducedVisuals) return;
        const host = event.currentTarget;
        const layer = layerRef.current;
        if (!layer) return;
        const bounds = host.getBoundingClientRect();
        const x = event.detail === 0 ? bounds.width / 2 : event.clientX - bounds.left;
        const y = event.detail === 0 ? bounds.height / 2 : event.clientY - bounds.top;
        const finite = (value: number, fallback: number) => (Number.isFinite(value) ? value : fallback);
        const count = Math.max(1, Math.min(12, Math.floor(finite(sparkCount, 6))));
        const safeRadius = Math.min(96, Math.max(6, finite(sparkRadius, 18)));
        const safeSize = Math.min(24, Math.max(2, finite(sparkSize, 8)));
        const safeDuration = Math.min(1600, Math.max(160, finite(duration, 420)));
        const sparks = Array.from({ length: count }, (_, index) => {
            const spark = document.createElement("i");
            spark.className = styles.spark;
            spark.setAttribute("aria-hidden", "true");
            spark.style.setProperty("--ocean-click-x", `${x}px`);
            spark.style.setProperty("--ocean-click-y", `${y}px`);
            spark.style.setProperty("--ocean-click-angle", `${(360 / count) * index}deg`);
            spark.style.setProperty("--ocean-click-radius", `${safeRadius}px`);
            spark.style.setProperty("--ocean-click-size", `${safeSize}px`);
            spark.style.setProperty("--ocean-click-duration", `${safeDuration}ms`);
            spark.style.setProperty("--ocean-click-spark-color", sparkColor);
            return spark;
        });
        layer.append(...sparks);
        const timer = window.setTimeout(() => {
            sparks.forEach((spark) => spark.remove());
            timersRef.current.delete(timer);
        }, safeDuration + 40);
        timersRef.current.add(timer);
    };

    return (
        <div {...props} className={[styles.root, className].filter(Boolean).join(" ")} onClick={handleClick} data-ocean-motion="click-spark">
            <span ref={layerRef} className={styles.sparkLayer} aria-hidden="true" />
            {children}
        </div>
    );
}
