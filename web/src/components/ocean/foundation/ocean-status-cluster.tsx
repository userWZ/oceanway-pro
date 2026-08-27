import { type HTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import styles from "./ocean-status-cluster.module.css";

export type OceanStatusTone = "neutral" | "info" | "success" | "warning" | "danger";

export type OceanStatusItem = {
    id: string;
    label: ReactNode;
    detail?: ReactNode;
    tone?: OceanStatusTone;
    icon?: ReactNode;
    loading?: boolean;
};

export type OceanStatusClusterProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    items: readonly OceanStatusItem[];
    label?: string;
    live?: boolean;
};

/** Compact text-backed health/status summary; color is supplementary only. */
export function OceanStatusCluster({ items, label = "状态摘要", live = false, className, ...props }: OceanStatusClusterProps) {
    const hasLoadingItem = items.some((item) => item.loading);
    return (
        <div {...props} className={cn(styles.root, className)} role="group" aria-label={label} aria-live={live ? "polite" : undefined} aria-busy={hasLoadingItem ? "true" : undefined} data-ocean-component="status-cluster">
            {items.map((item) => (
                <div key={item.id} className={cn(styles.item, item.loading && styles.loading)} data-ocean-status={item.tone ?? "neutral"} aria-busy={item.loading ? "true" : undefined}>
                    {item.loading ? (
                        <span className={cn(styles.dot, styles.loadingDot, styles[item.tone ?? "neutral"])} aria-hidden="true" />
                    ) : item.icon ? (
                        <span className={styles.icon} aria-hidden="true">
                            {item.icon}
                        </span>
                    ) : (
                        <span className={cn(styles.dot, styles[item.tone ?? "neutral"])} aria-hidden="true" />
                    )}
                    <span className={styles.copy}>
                        <span className={styles.label}>{item.label}</span>
                        {item.detail ? <span className={styles.detail}>{item.detail}</span> : null}
                    </span>
                </div>
            ))}
        </div>
    );
}
