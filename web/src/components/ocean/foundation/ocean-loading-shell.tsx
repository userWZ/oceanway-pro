import { type HTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import styles from "./ocean-loading-shell.module.css";

export type OceanLoadingShellProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    label?: ReactNode;
    children?: ReactNode;
    animated?: boolean;
};

/** Final-geometry loading shell; it never renders the legacy three-block flash. */
export function OceanLoadingShell({ label = "正在准备工作区", children, animated = true, className, ...props }: OceanLoadingShellProps) {
    return (
        <div {...props} className={cn(styles.root, animated && styles.animated, className)} role="status" aria-busy="true" data-ocean-component="loading-shell">
            {children ?? (
                <>
                    <div className={styles.header} aria-hidden="true" />
                    <div className={styles.body} aria-hidden="true">
                        <div className={styles.lines}>
                            <div className={styles.line} />
                            <div className={styles.line} />
                            <div className={styles.line} />
                        </div>
                        <div className={styles.block} />
                    </div>
                </>
            )}
            <span className={styles.label}>{label}</span>
        </div>
    );
}
