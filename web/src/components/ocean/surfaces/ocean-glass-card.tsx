"use client";

import { type ElementType, type HTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import styles from "./ocean-glass-card.module.css";

export type OceanGlassCardProps = HTMLAttributes<HTMLDivElement> & {
    children?: ReactNode;
    variant?: "hero" | "panel" | "card" | "control" | "sidebar";
    as?: "div" | "section" | "aside" | "nav";
    interactive?: boolean;
};

/** Static OceanWay glass surface. Use LiquidGlassLens only for the hero host. */
export function OceanGlassCard({ children, className, variant = "panel", as = "div", interactive = false, ...props }: OceanGlassCardProps) {
    const Component = as as ElementType;
    return (
        <Component {...props} className={cn("liquid-glass", "ocean-glass-card", styles.root, styles[variant], interactive && styles.interactive, className)} data-ocean-glass-variant={variant} data-ocean-interactive={interactive ? "true" : "false"}>
            {children}
        </Component>
    );
}
