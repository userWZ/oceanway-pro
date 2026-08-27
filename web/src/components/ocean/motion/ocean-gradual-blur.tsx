"use client";

import { type CSSProperties, type HTMLAttributes, type ReactNode } from "react";

import styles from "./ocean-gradual-blur.module.css";

export type OceanGradualBlurProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: ReactNode;
    edge?: "top" | "bottom";
    size?: number;
    color?: string;
    disabled?: boolean;
};

/** Scroll-edge blur veil inspired by React Bits GradualBlur; it adds no extra renderer. */
export function OceanGradualBlur({ children, edge = "bottom", size = 44, color = "var(--ocean-air-background)", disabled = false, className, style, ...props }: OceanGradualBlurProps) {
    const safeSize = Number.isFinite(size) ? Math.max(18, Math.min(120, size)) : 44;
    return (
        <div
            {...props}
            className={[styles.root, edge === "bottom" ? styles.bottom : undefined, disabled ? styles.disabled : undefined, className].filter(Boolean).join(" ")}
            style={{ ...style, "--ocean-gradual-blur-size": `${safeSize}px`, "--ocean-gradual-blur-color": color } as CSSProperties}
            data-ocean-motion="gradual-blur"
            data-ocean-effect-disabled={disabled ? "true" : "false"}
        >
            {children}
            <span className={styles.veil} aria-hidden="true" />
        </div>
    );
}
