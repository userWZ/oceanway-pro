import { type HTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import styles from "./ocean-workspace-shell.module.css";

/**
 * Presentation-only workspace frame. Routing, session state and page data stay
 * in the application adapter that supplies these slots.
 */
export type OceanWorkspaceShellProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: ReactNode;
    background?: ReactNode;
    sidebar?: ReactNode;
    header?: ReactNode;
    mobileDrawer?: ReactNode;
    contentClassName?: string;
};

export function OceanWorkspaceShell({ children, background, sidebar, header, mobileDrawer, className, contentClassName, ...props }: OceanWorkspaceShellProps) {
    return (
        <div {...props} className={cn("workspace-shell flex h-dvh min-h-0 overflow-hidden bg-background text-foreground", styles.root, className)} data-ocean-background={background ? "continuous" : "fallback"} data-ocean-component="workspace-shell">
            {background ? <div className={styles.background}>{background}</div> : null}
            {sidebar}
            <div className={cn("flex min-w-0 flex-1 flex-col overflow-hidden", styles.main)}>
                {header}
                <div className={cn("workspace-shell-content min-h-0 min-w-0 flex-1 overflow-hidden", styles.content, contentClassName)}>{children}</div>
            </div>
            {mobileDrawer}
        </div>
    );
}
