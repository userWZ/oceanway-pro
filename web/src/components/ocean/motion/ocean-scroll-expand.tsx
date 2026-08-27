"use client";

import { type CSSProperties, type HTMLAttributes, type ReactNode } from "react";

import styles from "./ocean-scroll-expand.module.css";

export type OceanScrollExpandProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: ReactNode;
    fromScale?: number;
    toScale?: number;
    disabled?: boolean;
};

/** ScrollExpand-inspired local media reveal using native scroll-driven CSS when available. */
export function OceanScrollExpand({ children, fromScale = 0.94, toScale = 1, disabled = false, className, style, ...props }: OceanScrollExpandProps) {
    const safeFrom = Number.isFinite(fromScale) ? Math.max(0.82, Math.min(1, fromScale)) : 0.94;
    const safeTo = Number.isFinite(toScale) ? Math.max(safeFrom, Math.min(1.08, toScale)) : 1;
    return (
        <div
            {...props}
            className={[styles.root, disabled ? styles.disabled : undefined, className].filter(Boolean).join(" ")}
            style={{ ...style, "--ocean-scroll-expand-from": safeFrom, "--ocean-scroll-expand-to": safeTo } as CSSProperties}
            data-ocean-motion="scroll-expand"
            data-ocean-effect-disabled={disabled ? "true" : "false"}
        >
            {children}
        </div>
    );
}
