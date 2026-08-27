import { type ButtonHTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import styles from "./ocean-utility-control.module.css";

type OceanUtilityControlBase = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label"> & {
    icon?: ReactNode;
    active?: boolean;
    size?: "sm" | "md";
};

type LabeledUtilityControlProps = OceanUtilityControlBase & {
    label: ReactNode;
    children?: never;
    "aria-label"?: string;
};

type ChildUtilityControlProps = OceanUtilityControlBase & {
    label?: never;
    children: ReactNode;
    "aria-label"?: string;
};

type IconOnlyUtilityControlProps = OceanUtilityControlBase & {
    icon: ReactNode;
    label?: never;
    children?: never;
    "aria-label": string;
};

export type OceanUtilityControlProps = LabeledUtilityControlProps | ChildUtilityControlProps | IconOnlyUtilityControlProps;

/** Neutral icon/segment action used by shells, rails and secondary toolbars. */
export function OceanUtilityControl({ icon, label, children, active, size = "sm", className, type = "button", "aria-label": ariaLabel, ...props }: OceanUtilityControlProps) {
    const visibleLabel = label ?? children;
    const computedLabel = ariaLabel ?? (typeof visibleLabel === "string" ? visibleLabel : undefined);
    return (
        <button
            {...props}
            type={type}
            className={cn(styles.root, styles[size], !visibleLabel && styles.iconOnly, active && styles.active, className)}
            aria-label={computedLabel}
            aria-pressed={active === undefined ? undefined : active}
            data-ocean-component="utility-control"
            data-ocean-active={active ? "true" : "false"}
        >
            {icon ? (
                <span className={styles.icon} aria-hidden={computedLabel ? "true" : undefined}>
                    {icon}
                </span>
            ) : null}
            {visibleLabel ? <span className={styles.label}>{visibleLabel}</span> : null}
        </button>
    );
}
