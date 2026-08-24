"use client";

import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { isFullscreenWorkspacePath } from "@/components/layout/app-workspace-path";
import { MobileNavDrawer } from "@/components/layout/mobile-nav-drawer";
import { OceanParticleBackground } from "@/components/layout/ocean-particle-background";
import { SiteLogo } from "@/components/layout/site-logo";
import { UserStatusActions } from "@/components/layout/user-status-actions";
import { navigationToolForPathname } from "@/constant/navigation-tools";
import { DEFAULT_SITE_TITLE, resolveSiteTitle } from "@/lib/site-brand";
import { cn } from "@/lib/utils";
import { usePublicSessionStore } from "@/stores/use-public-session-store";

const PAGE_TITLES: Record<string, string> = {
    "": "首页",
    billing: "充值中心",
    help: "帮助中心",
    profile: "个人中心",
};

export function AppWorkspaceShell({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    const [sidebarExpanded, setSidebarExpanded] = useState(true);
    const site = usePublicSessionStore((state) => state.payload?.settings?.site) || { title: DEFAULT_SITE_TITLE, logoUrl: "/logo.svg" };
    const siteTitle = resolveSiteTitle(site.title);
    const tool = navigationToolForPathname(pathname);
    const fullscreen = isFullscreenWorkspacePath(pathname);
    const home = pathname === "/";
    const rootSlug = pathname.split("/").filter(Boolean)[0] || "";
    const pageTitle = tool?.label || PAGE_TITLES[rootSlug] || "工作空间";

    if (fullscreen) return <div className="h-dvh min-h-0 overflow-hidden">{children}</div>;

    return (
        <div className={cn("workspace-shell flex h-dvh min-h-0 overflow-hidden bg-background text-foreground", home && "workspace-shell-home")}>
            {home ? <OceanParticleBackground /> : null}
            <AppSidebar activeToolSlug={tool?.slug} expanded={sidebarExpanded} />
            <div className={cn("flex min-w-0 flex-1 flex-col overflow-hidden", home && "relative z-10")}>
                <header className={cn("flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-[var(--ocean-air-surface)] px-3 backdrop-blur-xl sm:px-4 lg:px-7", home && "h-14 border-0 bg-transparent lg:hidden")}>
                    <div className="flex min-w-0 items-center gap-2.5">
                        <button
                            type="button"
                            className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-stone-600 transition hover:bg-stone-100 hover:text-stone-950 lg:hidden dark:text-stone-300 dark:hover:bg-stone-900 dark:hover:text-white"
                            onClick={() => setMobileNavOpen(true)}
                            aria-label="打开导航菜单"
                            title="导航菜单"
                        >
                            <Menu className="size-5" />
                        </button>
                        <Link href={home ? "/" : "/create"} className="inline-flex shrink-0 items-center lg:hidden" aria-label={siteTitle}>
                            <SiteLogo logoUrl={site.logoUrl} className="size-6" />
                        </Link>
                        <button
                            type="button"
                            className={cn(
                                "hidden size-8 shrink-0 items-center justify-center rounded-[12px] text-[var(--ocean-air-text-muted)] transition hover:bg-[var(--ocean-air-surface-soft)] hover:text-[var(--ocean-air-text)] lg:inline-flex",
                                home && "lg:hidden",
                            )}
                            onClick={() => setSidebarExpanded((value) => !value)}
                            aria-label={sidebarExpanded ? "收起侧边栏" : "展开侧边栏"}
                            title={sidebarExpanded ? "收起侧边栏" : "展开侧边栏"}
                            aria-pressed={sidebarExpanded}
                        >
                            {sidebarExpanded ? <PanelLeftClose className="size-[17px]" /> : <PanelLeftOpen className="size-[17px]" />}
                        </button>
                        <div className={cn("min-w-0", home && "lg:hidden")}>
                            <div className="truncate text-sm font-semibold text-[var(--ocean-air-text)]">{pageTitle}</div>
                        </div>
                    </div>
                    <div className={cn("min-w-0 max-w-[calc(100vw-6.5rem)] shrink-0 overflow-visible sm:max-w-[calc(100vw-8rem)] lg:max-w-none", home && "lg:hidden")}>
                        <UserStatusActions />
                    </div>
                </header>
                <div className={cn("workspace-shell-content min-h-0 min-w-0 flex-1 overflow-hidden bg-[var(--ocean-air-surface)]", home && "bg-transparent")}>{children}</div>
            </div>
            <MobileNavDrawer open={mobileNavOpen} activeToolSlug={tool?.slug} onClose={() => setMobileNavOpen(false)} />
        </div>
    );
}
