"use client";

import { Drawer, type DrawerProps } from "antd";
import { type ReactNode } from "react";

import { cn } from "@/lib/utils";

import styles from "./ocean-mobile-drawer.module.css";

export type OceanMobileDrawerProps = Omit<DrawerProps, "children"> & {
    children?: ReactNode;
};

/** Shared mobile navigation surface; routing and session data stay in the caller. */
export function OceanMobileDrawer({ children, className, styles: drawerStyles, ...props }: OceanMobileDrawerProps) {
    const defaultStyles = {
        header: { borderBottomColor: "var(--ocean-glass-divider)" },
        body: { padding: "14px 16px 20px" },
        section: { background: "var(--ocean-glass-strong)" },
    } as const;

    return (
        <div data-ocean-component="mobile-drawer" style={{ display: "contents" }}>
            <Drawer {...props} className={cn(styles.root, className)} styles={drawerStyles ?? defaultStyles}>
                {children}
            </Drawer>
        </div>
    );
}
