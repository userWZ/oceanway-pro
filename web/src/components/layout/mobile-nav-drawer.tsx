"use client";

import { Drawer } from "antd";
import { CircleHelp, Home, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { SiteLogo } from "@/components/layout/site-logo";
import { navigationGroups, navigationTools, type NavigationToolSlug } from "@/constant/navigation-tools";
import { cn } from "@/lib/utils";
import { DEFAULT_SITE_TITLE, resolveSiteTitle } from "@/lib/site-brand";
import { usePublicSessionStore } from "@/stores/use-public-session-store";
import { useUserStore } from "@/stores/use-user-store";

type MobileNavDrawerProps = {
    open: boolean;
    activeToolSlug?: NavigationToolSlug;
    onClose: () => void;
};

export function MobileNavDrawer({ open, activeToolSlug, onClose }: MobileNavDrawerProps) {
    const pathname = usePathname();
    const router = useRouter();
    const previousPathnameRef = useRef(pathname);
    const site = usePublicSessionStore((state) => state.payload?.settings?.site) || { title: DEFAULT_SITE_TITLE, logoUrl: "/logo.svg" };
    const siteTitle = resolveSiteTitle(site.title);
    const user = useUserStore((state) => state.user);
    const homeActive = pathname === "/";
    const helpActive = pathname.startsWith("/help");
    const adminActive = pathname.startsWith("/admin");

    useEffect(() => {
        if (previousPathnameRef.current === pathname) return;
        previousPathnameRef.current = pathname;
        onClose();
    }, [onClose, pathname]);

    return (
        <Drawer
            title={
                <Link href="/" onClick={onClose} className="inline-flex min-w-0 items-center gap-2.5 text-base font-semibold leading-none text-[var(--ocean-air-text)]">
                    <SiteLogo logoUrl={site.logoUrl} className="size-8" />
                    <span className="truncate">OceanWay</span>
                </Link>
            }
            placement="left"
            size={288}
            open={open}
            onClose={onClose}
            className="ocean-liquid-drawer lg:hidden"
            styles={{
                header: { borderBottomColor: "var(--ocean-air-border)", minHeight: 68, padding: "14px 18px" },
                body: { padding: "14px 16px 20px" },
                section: { background: "var(--ocean-glass-strong)", backdropFilter: "blur(24px) saturate(1.45)", borderRadius: "0 24px 24px 0" },
            }}
        >
            <Link
                href="/"
                onClick={onClose}
                className={cn(
                    "mb-4 flex min-h-11 items-center gap-3 rounded-[14px] border px-3 py-2.5 text-sm transition",
                    homeActive
                        ? "border-white/70 bg-white/45 font-medium text-[var(--ocean-air-primary)] shadow-sm dark:border-white/10 dark:bg-white/8"
                        : "border-transparent text-[var(--ocean-air-text-muted)] hover:bg-white/30 hover:text-[var(--ocean-air-text)] dark:hover:bg-white/5",
                )}
                aria-current={homeActive ? "page" : undefined}
            >
                <Home className="size-[18px] shrink-0" />
                <span className="min-w-0 flex-1 truncate">首页</span>
            </Link>
            {navigationGroups.map((group, groupIndex) => (
                <div key={group.id} className={cn(groupIndex > 0 && "mt-5")}>
                    <div className="mb-1 px-3 text-[11px] font-medium text-[var(--ocean-air-text-muted)]">{group.label}</div>
                    <div className="space-y-1">
                        {navigationTools
                            .filter((tool) => tool.group === group.id)
                            .map((tool) => {
                                const Icon = tool.icon;
                                const active = tool.slug === activeToolSlug;
                                return (
                                    <Link
                                        key={tool.slug}
                                        href={`/${tool.slug}`}
                                        prefetch
                                        onMouseEnter={() => router.prefetch(`/${tool.slug}`)}
                                        onFocus={() => router.prefetch(`/${tool.slug}`)}
                                        onClick={onClose}
                                        className={cn(
                                            "flex min-h-11 items-center gap-3 rounded-[14px] px-3 py-2.5 text-sm transition",
                                            active ? "bg-[var(--ocean-air-surface-soft)] font-medium text-[var(--ocean-air-primary)]" : "text-[var(--ocean-air-text-muted)] hover:bg-[var(--ocean-air-surface-soft)] hover:text-[var(--ocean-air-primary)]",
                                        )}
                                        aria-current={active ? "page" : undefined}
                                    >
                                        <Icon className="size-[18px] shrink-0" />
                                        <span className="min-w-0 flex-1 truncate">{tool.label}</span>
                                        <span className={cn("size-1.5 rounded-full", active ? "bg-current" : "bg-transparent")} />
                                    </Link>
                                );
                            })}
                    </div>
                </div>
            ))}
            <div className="mt-5 border-t border-border pt-4">
                {user?.role === "admin" ? (
                    <Link
                        href="/admin"
                        prefetch
                        onMouseEnter={() => router.prefetch("/admin")}
                        onFocus={() => router.prefetch("/admin")}
                        onClick={onClose}
                        className={cn(
                            "mb-1 flex min-h-11 items-center gap-3 rounded-[14px] px-3 py-2.5 text-sm transition",
                            adminActive ? "bg-[var(--ocean-air-surface-soft)] font-medium text-[var(--ocean-air-primary)]" : "text-[var(--ocean-air-text-muted)] hover:bg-[var(--ocean-air-surface-soft)] hover:text-[var(--ocean-air-primary)]",
                        )}
                        aria-current={adminActive ? "page" : undefined}
                    >
                        <Settings className="size-[18px] shrink-0" />
                        <span className="min-w-0 flex-1 truncate">管理后台</span>
                    </Link>
                ) : null}
                <Link
                    href="/help"
                    prefetch
                    onMouseEnter={() => router.prefetch("/help")}
                    onFocus={() => router.prefetch("/help")}
                    onClick={onClose}
                    className={cn(
                        "flex min-h-11 items-center gap-3 rounded-[14px] px-3 py-2.5 text-sm transition",
                        helpActive ? "bg-[var(--ocean-air-surface-soft)] font-medium text-[var(--ocean-air-primary)]" : "text-[var(--ocean-air-text-muted)] hover:bg-[var(--ocean-air-surface-soft)] hover:text-[var(--ocean-air-primary)]",
                    )}
                    aria-current={helpActive ? "page" : undefined}
                >
                    <CircleHelp className="size-[18px] shrink-0" />
                    <span className="min-w-0 flex-1 truncate">帮助</span>
                    <span className={cn("size-1.5 rounded-full", helpActive ? "bg-current" : "bg-transparent")} />
                </Link>
            </div>
        </Drawer>
    );
}
