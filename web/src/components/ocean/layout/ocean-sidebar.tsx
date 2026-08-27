import { type AnchorHTMLAttributes, type ComponentType, type HTMLAttributes, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import styles from "./ocean-sidebar.module.css";

export type OceanSidebarProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
    expanded: boolean;
    brand?: ReactNode;
    navigation?: ReactNode;
    footer?: ReactNode;
    account?: ReactNode;
    navClassName?: string;
    footerClassName?: string;
    accountClassName?: string;
};

/** Stable visual shell for the desktop destination sidebar. */
export function OceanSidebar({ expanded, brand, navigation, footer, account, className, navClassName, footerClassName, accountClassName, ...props }: OceanSidebarProps) {
    return (
        <aside {...props} className={cn(styles.root, className)} data-ocean-component="sidebar" data-expanded={expanded ? "true" : "false"}>
            {brand ? <div className={styles.brand}>{brand}</div> : null}
            {navigation ? (
                <nav className={cn(styles.navigation, navClassName)} aria-label="工作空间导航">
                    {navigation}
                </nav>
            ) : null}
            {footer ? <div className={cn(styles.footer, footerClassName)}>{footer}</div> : null}
            {account ? <div className={cn(styles.account, accountClassName)}>{account}</div> : null}
        </aside>
    );
}

export type OceanSidebarAnchorProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children" | "href"> & {
    href: string;
};

export type OceanSidebarLinkProps = Omit<OceanSidebarAnchorProps, "href"> & {
    href: string;
    label: ReactNode;
    icon: LucideIcon;
    active?: boolean;
    expanded?: boolean;
    compact?: boolean;
    renderLink?: (props: OceanSidebarAnchorProps, content: ReactNode) => ReactNode;
};

/** Reusable neutral destination row. A router adapter can supply renderLink. */
export function OceanSidebarLink({ href, label, icon: Icon, active = false, expanded = true, compact = false, className, renderLink, ...props }: OceanSidebarLinkProps) {
    const accessibleLabel = props["aria-label"] ?? (typeof label === "string" || typeof label === "number" ? String(label) : "导航项");
    const content = (
        <>
            <Icon className={cn("size-[19px] shrink-0 transition-transform duration-300 group-hover:scale-105", active && "text-[var(--ocean-air-primary)]")} aria-hidden="true" />
            {expanded ? (
                <span className="min-w-0 truncate" style={{ color: active ? "var(--ocean-air-text)" : "var(--ocean-air-text-muted)" }}>
                    {label}
                </span>
            ) : null}
        </>
    );
    const linkProps: OceanSidebarAnchorProps = {
        ...props,
        href,
        "aria-label": accessibleLabel,
        title: props.title ?? accessibleLabel,
        className: cn(
            "ocean-sidebar-link group flex items-center rounded-[14px] border border-transparent text-sm font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200",
            compact ? "h-9" : "h-[48px]",
            expanded ? "gap-3 px-3" : "justify-center px-2",
            active
                ? "ocean-sidebar-link-active bg-[color-mix(in_srgb,var(--ocean-air-surface)_32%,transparent)] text-[var(--ocean-air-text)] shadow-[0_8px_20px_var(--ocean-air-shadow-soft)]"
                : "text-[var(--ocean-air-text-muted)] hover:bg-[color-mix(in_srgb,var(--ocean-air-surface)_35%,transparent)] hover:text-[var(--ocean-air-text)]",
            className,
        ),
        style: { ...props.style, color: active ? "var(--ocean-air-text)" : "var(--ocean-air-text-muted)" },
        "aria-current": active ? "page" : undefined,
    };

    if (renderLink) return renderLink(linkProps, content);
    return <a {...linkProps}>{content}</a>;
}

export type OceanSidebarLinkComponent = ComponentType<OceanSidebarLinkProps>;
