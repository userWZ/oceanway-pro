"use client";

import { type CSSProperties, type ElementType, type HTMLAttributes, type ReactNode } from "react";

import { oceanGlassCssVariables, type OceanGlassMaterial } from "@/components/layout/ocean-liquid-glass-material";
import { cn } from "@/lib/utils";

import styles from "./ocean-glass-card.module.css";

export type OceanGlassCardProps = HTMLAttributes<HTMLDivElement> & {
    children?: ReactNode;
    variant?: "hero" | "panel" | "card" | "control" | "sidebar";
    as?: "div" | "section" | "aside" | "nav";
    interactive?: boolean;
    /** Optional renderer-neutral material overrides; cards stay CSS-only. */
    material?: Partial<OceanGlassMaterial>;
};

/** Static OceanWay glass surface. Use LiquidGlassLens only for the hero host. */
export function OceanGlassCard({ children, className, variant = "panel", as = "div", interactive = false, material, style, ...props }: OceanGlassCardProps) {
    const Component = as as ElementType;
    const materialStyle = oceanGlassCssVariables(material) as CSSProperties;
    return (
        <Component
            {...props}
            className={cn("liquid-glass", "ocean-glass-card", styles.root, styles[variant], interactive && styles.interactive, className)}
            style={{ ...materialStyle, ...style }}
            data-ocean-glass-variant={variant}
            data-ocean-interactive={interactive ? "true" : "false"}
            data-ocean-glass-material={material ? "custom" : "default"}
        >
            {children}
        </Component>
    );
}
