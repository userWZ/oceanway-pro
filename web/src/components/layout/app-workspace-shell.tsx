"use client";

import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { isFullscreenWorkspacePath } from "@/components/layout/app-workspace-path";
import { MobileNavDrawer } from "@/components/layout/mobile-nav-drawer";
import { OceanAmbientBackground, OceanWorkspaceShell } from "@/components/ocean";
import { SiteLogo } from "@/components/layout/site-logo";
import { UserStatusActions } from "@/components/layout/user-status-actions";
import { navigationToolForPathname } from "@/constant/navigation-tools";
import { DEFAULT_SITE_TITLE, resolveSiteTitle } from "@/lib/site-brand";
import { oceanAirPalette } from "@/lib/ocean-air-theme";
import { cn } from "@/lib/utils";
import { usePublicSessionStore } from "@/stores/use-public-session-store";
import { useThemeStore } from "@/stores/use-theme-store";

import styles from "./app-workspace-shell.module.css";

const PAGE_TITLES: Record<string, string> = {
    "": "首页",
    billing: "充值中心",
    components: "组件实验室",
    help: "帮助中心",
    profile: "个人中心",
};

// The component lab is the only route that mounts the heavier React Bits OGL
// field. Keep it out of the normal workspace chunk and never create a second
// renderer on product pages.
const MoltenMetal = dynamic(() => import("@/components/ocean/backgrounds/molten-metal").then((module) => module.MoltenMetal), { ssr: false, loading: () => null });

export function AppWorkspaceShell({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    const [sidebarExpanded, setSidebarExpanded] = useState(true);
    const site = usePublicSessionStore((state) => state.payload?.settings?.site) || { title: DEFAULT_SITE_TITLE, logoUrl: "/logo.svg" };
    const theme = useThemeStore((state) => state.theme);
    const siteTitle = resolveSiteTitle(site.title);
    const tool = navigationToolForPathname(pathname);
    const fullscreen = isFullscreenWorkspacePath(pathname);
    const home = pathname === "/";
    // The canvas library is a content view of the home workspace, not a
    // second visual product. It shares the same ocean field, glass material
    // layer and left navigation; only the page content changes.
    const oceanAirWorkspace = home || pathname === "/canvas" || pathname === "/components";
    const moltenPalette = theme === "dark" ? oceanAirPalette.dark : oceanAirPalette.light;
    const rootSlug = pathname.split("/").filter(Boolean)[0] || "";
    const pageTitle = tool?.label || PAGE_TITLES[rootSlug] || "工作空间";

    if (fullscreen) return <div className="h-dvh min-h-0 overflow-hidden">{children}</div>;

    const background = oceanAirWorkspace ? (
        pathname === "/components" ? (
            <MoltenMetal
                color1={moltenPalette.primary}
                color2={moltenPalette.sky}
                color3={moltenPalette.surfaceStrong}
                speed={0.3}
                scale={3.4}
                detail={4}
                glow={1.85}
                coreSize={0.13}
                swirl={1}
                fold={-0.2}
                blackPoint={0.015}
                brightness={1.3}
                colorMode="frost"
                grain={false}
                mouseInteraction
                mouseStrength={0.2}
                opacity={0.86}
            />
        ) : (
            <OceanAmbientBackground />
        )
    ) : null;

    const header = (
        <header
            className={cn("flex h-16 shrink-0 items-center justify-between gap-3 px-3 sm:px-4 lg:px-7", styles.oceanHeader, oceanAirWorkspace && ["h-14 border-0 bg-transparent", styles.oceanMobileHeader])}
            data-ocean-header
            data-ocean-surface={oceanAirWorkspace ? "ambient" : "glass"}
        >
            <div className="flex min-w-0 items-center gap-2.5">
                <button
                    type="button"
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-[12px] text-[var(--ocean-air-text-muted)] transition hover:bg-[color-mix(in_srgb,var(--ocean-air-surface)_42%,transparent)] hover:text-[var(--ocean-air-text)] lg:hidden"
                    onClick={() => setMobileNavOpen(true)}
                    aria-label="打开导航菜单"
                    title="导航菜单"
                >
                    <Menu className="size-5" />
                </button>
                <Link href={oceanAirWorkspace ? "/" : "/create"} className="inline-flex shrink-0 items-center lg:hidden" aria-label={siteTitle}>
                    <SiteLogo logoUrl={site.logoUrl} className="size-6" />
                </Link>
                <button
                    type="button"
                    className={cn(
                        "hidden size-8 shrink-0 items-center justify-center rounded-[12px] text-[var(--ocean-air-text-muted)] transition hover:bg-[var(--ocean-air-surface-soft)] hover:text-[var(--ocean-air-text)] lg:inline-flex",
                        oceanAirWorkspace && "lg:hidden",
                    )}
                    onClick={() => setSidebarExpanded((value) => !value)}
                    aria-label={sidebarExpanded ? "收起侧边栏" : "展开侧边栏"}
                    title={sidebarExpanded ? "收起侧边栏" : "展开侧边栏"}
                    aria-pressed={sidebarExpanded}
                >
                    {sidebarExpanded ? <PanelLeftClose className="size-[17px]" /> : <PanelLeftOpen className="size-[17px]" />}
                </button>
                <div className={cn("min-w-0", oceanAirWorkspace && "lg:hidden")}>
                    <div className="truncate text-sm font-semibold text-[var(--ocean-air-text)]">{pageTitle}</div>
                </div>
            </div>
            <div className={cn("min-w-0 max-w-[calc(100vw-6.5rem)] shrink-0 overflow-visible sm:max-w-[calc(100vw-8rem)] lg:max-w-none", oceanAirWorkspace && "lg:hidden")}>
                <UserStatusActions showThemeToggle={!oceanAirWorkspace} />
            </div>
        </header>
    );

    return (
        <OceanWorkspaceShell
            className={cn(styles.oceanWorkspace, oceanAirWorkspace && "workspace-shell-home workspace-shell-ocean")}
            background={background}
            sidebar={<AppSidebar activeToolSlug={tool?.slug} expanded={sidebarExpanded} />}
            header={header}
            mobileDrawer={<MobileNavDrawer open={mobileNavOpen} activeToolSlug={tool?.slug} onClose={() => setMobileNavOpen(false)} />}
            contentClassName={cn("bg-[var(--ocean-air-surface)]", oceanAirWorkspace && "bg-transparent")}
        >
            {children}
        </OceanWorkspaceShell>
    );
}
