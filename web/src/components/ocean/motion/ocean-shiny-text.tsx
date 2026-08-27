"use client";

import { type CSSProperties, type HTMLAttributes, type ReactNode } from "react";

import styles from "./ocean-shiny-text.module.css";

export type OceanShinyTextProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
    children?: ReactNode;
    tone?: "neutral" | "accent" | "quiet";
    speed?: number;
    disabled?: boolean;
};

/** CSS-only OceanWay adaptation of React Bits ShinyText. */
export function OceanShinyText({ children, className, tone = "neutral", speed = 5.2, disabled = false, ...props }: OceanShinyTextProps) {
    const safeSpeed = Number.isFinite(speed) ? Math.max(2, Math.min(24, speed)) : 5.2;
    return (
        <span
            {...props}
            className={[styles.root, styles[tone], disabled ? styles.disabled : undefined, className].filter(Boolean).join(" ")}
            style={{ ...props.style, "--ocean-shine-speed": `${safeSpeed}s` } as CSSProperties}
            data-ocean-motion="shiny-text"
            data-ocean-effect-disabled={disabled ? "true" : "false"}
        >
            {children}
        </span>
    );
}
