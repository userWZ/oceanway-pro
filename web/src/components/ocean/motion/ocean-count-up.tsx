"use client";

import { useEffect, useMemo, useState, type HTMLAttributes } from "react";

import styles from "./ocean-count-up.module.css";

export type OceanCountUpProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
    to: number;
    from?: number;
    durationMs?: number;
    decimals?: number;
    prefix?: string;
    suffix?: string;
    locale?: string;
    disabled?: boolean;
};

/** CountUp adaptation for non-financial summary metrics only; values remain text-readable. */
export function OceanCountUp({ to, from = 0, durationMs = 720, decimals = 0, prefix = "", suffix = "", locale = "zh-CN", disabled = false, className, ...props }: OceanCountUpProps) {
    const target = Number.isFinite(to) ? to : 0;
    const startValue = Number.isFinite(from) ? from : 0;
    const safeDecimals = Number.isFinite(decimals) ? Math.max(0, Math.min(3, Math.floor(decimals))) : 0;
    const [value, setValue] = useState(startValue);
    const [reduced, setReduced] = useState(false);
    const formatter = useMemo(() => {
        try {
            return new Intl.NumberFormat(locale, { minimumFractionDigits: safeDecimals, maximumFractionDigits: safeDecimals });
        } catch {
            // A malformed locale should never take down a dashboard summary.
            return new Intl.NumberFormat("zh-CN", { minimumFractionDigits: safeDecimals, maximumFractionDigits: safeDecimals });
        }
    }, [locale, safeDecimals]);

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
        if (disabled || reduced || startValue === target) {
            setValue(target);
            return;
        }
        const duration = Number.isFinite(durationMs) ? Math.max(180, Math.min(2400, durationMs)) : 720;
        let frame = 0;
        const startedAt = performance.now();
        const tick = (now: number) => {
            const progress = Math.min(1, (now - startedAt) / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            setValue(startValue + (target - startValue) * eased);
            if (progress < 1) frame = window.requestAnimationFrame(tick);
        };
        frame = window.requestAnimationFrame(tick);
        return () => window.cancelAnimationFrame(frame);
    }, [disabled, durationMs, reduced, startValue, target]);

    const targetText = `${prefix}${formatter.format(target)}${suffix}`;
    const valueText = `${prefix}${formatter.format(value)}${suffix}`;
    return (
        <span {...props} className={[styles.root, className].filter(Boolean).join(" ")} data-ocean-motion="count-up" data-ocean-effect-disabled={disabled || reduced ? "true" : "false"}>
            <span className={styles.srOnly}>{targetText}</span>
            <span className={styles.value} aria-hidden="true">
                {valueText}
            </span>
        </span>
    );
}
