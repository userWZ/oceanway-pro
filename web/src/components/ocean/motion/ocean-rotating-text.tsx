"use client";

import { useEffect, useMemo, useState, type HTMLAttributes } from "react";

import styles from "./ocean-rotating-text.module.css";

export type OceanRotatingTextProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
    items: readonly string[];
    intervalMs?: number;
    disabled?: boolean;
};

/** Local rotating copy inspired by React Bits RotatingText; the first item stays in the accessible tree. */
export function OceanRotatingText({ items, intervalMs = 2800, disabled = false, className, ...props }: OceanRotatingTextProps) {
    const safeItems = useMemo(() => items.filter((item) => typeof item === "string" && item.length > 0).slice(0, 12), [items]);
    const [index, setIndex] = useState(0);
    const [reduced, setReduced] = useState(false);

    useEffect(() => {
        if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
        const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
        const transparencyQuery = window.matchMedia("(prefers-reduced-transparency: reduce)");
        const forcedColorsQuery = window.matchMedia("(forced-colors: active)");
        const sync = () => setReduced(motionQuery.matches || transparencyQuery.matches || forcedColorsQuery.matches);
        sync();
        motionQuery.addEventListener?.("change", sync);
        transparencyQuery.addEventListener?.("change", sync);
        forcedColorsQuery.addEventListener?.("change", sync);
        return () => {
            motionQuery.removeEventListener?.("change", sync);
            transparencyQuery.removeEventListener?.("change", sync);
            forcedColorsQuery.removeEventListener?.("change", sync);
        };
    }, []);

    useEffect(() => {
        setIndex(0);
    }, [safeItems.length]);

    useEffect(() => {
        if (disabled || reduced || safeItems.length < 2) return;
        const safeInterval = Number.isFinite(intervalMs) ? Math.max(1400, Math.min(12000, intervalMs)) : 2800;
        const timer = window.setInterval(() => setIndex((current) => (current + 1) % safeItems.length), safeInterval);
        return () => window.clearInterval(timer);
    }, [disabled, intervalMs, reduced, safeItems.length]);

    const firstItem = safeItems[0] ?? "";
    const currentItem = disabled || reduced ? firstItem : (safeItems[index] ?? firstItem);
    return (
        <span {...props} className={[styles.root, className].filter(Boolean).join(" ")} data-ocean-motion="rotating-text" data-ocean-effect-disabled={disabled || reduced ? "true" : "false"}>
            <span className={styles.srOnly}>{firstItem}</span>
            <span key={`${currentItem}-${index}`} className={styles.word} aria-hidden="true">
                {currentItem}
            </span>
        </span>
    );
}
