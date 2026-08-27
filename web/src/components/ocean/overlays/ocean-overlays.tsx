"use client";

import { Drawer, Modal, Popover, type DrawerProps, type ModalProps, type PopoverProps } from "antd";
import { type ReactNode } from "react";

import { cn } from "@/lib/utils";

import styles from "./ocean-overlays.module.css";

/** Ant-backed semantic dialog with the Ocean Air material contract. */
export function OceanDialog({ className, rootClassName, ...props }: ModalProps) {
    return (
        <div data-ocean-component="dialog" style={{ display: "contents" }}>
            <Modal {...props} className={cn(styles.dialog, className)} rootClassName={cn(styles.dialogRoot, rootClassName)} />
        </div>
    );
}

/** Ant-backed drawer with one adaptive glass surface and reduced-motion fallback. */
export function OceanDrawer({ className, rootClassName, ...props }: DrawerProps) {
    return (
        <div data-ocean-component="drawer" style={{ display: "contents" }}>
            <Drawer {...props} className={cn(styles.drawer, className)} rootClassName={cn(styles.drawerRoot, rootClassName)} />
        </div>
    );
}

/** Ant-backed popover; the trigger and content remain ordinary DOM for a11y. */
export function OceanPopover({ classNames, className, ...props }: PopoverProps & { children?: ReactNode }) {
    const mergedClassNames =
        typeof classNames === "function"
            ? (info: { props: PopoverProps }) => {
                  const resolved = classNames(info);
                  return { ...resolved, root: cn(styles.popoverRoot, typeof resolved?.root === "string" ? resolved.root : undefined) };
              }
            : { ...classNames, root: cn(styles.popoverRoot, typeof classNames?.root === "string" ? classNames.root : undefined) };
    return (
        <div data-ocean-component="popover" style={{ display: "contents" }}>
            <Popover {...props} className={className} classNames={mergedClassNames} />
        </div>
    );
}
