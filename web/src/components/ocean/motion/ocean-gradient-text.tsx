"use client";

import { type CSSProperties, type HTMLAttributes, type ReactNode } from "react";

import styles from "./ocean-gradient-text.module.css";

export type OceanGradientTextProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
    children?: ReactNode;
    tone?: "neutral" | "ocean" | "quiet";
    speed?: number;
    disabled?: boolean;
};

/** Small, token-bound GradientText adaptation for eyebrow labels and short metadata. */
export function OceanGradientText({ children, className, style, tone = "quiet", speed = 7, disabled = false, ...props }: OceanGradientTextProps) {
    const safeSpeed = Number.isFinite(speed) ? Math.max(3, Math.min(18, speed)) : 7;
    return (
        <span
            {...props}
            className={[styles.root, styles[tone], disabled ? styles.disabled : undefined, className].filter(Boolean).join(" ")}
            style={{ ...style, "--ocean-gradient-speed": `${safeSpeed}s` } as CSSProperties}
            data-ocean-motion="gradient-text"
            data-ocean-effect-disabled={disabled ? "true" : "false"}
        >
            {children}
        </span>
    );
}
