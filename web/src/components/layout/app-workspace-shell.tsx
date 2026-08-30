"use client";

import { Menu } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { isFullscreenWorkspacePath } from "@/components/layout/app-workspace-path";
import { MobileNavDrawer } from "@/components/layout/mobile-nav-drawer";
import { OceanSpotlight, OceanWorkspaceShell } from "@/components/ocean";
import { SiteLogo } from "@/components/layout/site-logo";
import { navigationToolForPathname } from "@/constant/navigation-tools";
import { DEFAULT_SITE_TITLE, resolveSiteTitle } from "@/lib/site-brand";
import { oceanAirPalette } from "@/lib/ocean-air-theme";
import { cn } from "@/lib/utils";
import { usePublicSessionStore } from "@/stores/use-public-session-store";
import { useThemeStore } from "@/stores/use-theme-store";

import styles from "./app-workspace-shell.module.css";

// Keep the heavier React Bits OGL field behind a dynamic import. The same
// single instance is used by every non-fullscreen workspace route so the
// component-lab material is the product background, rather than a second
// page-specific renderer.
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
    if (fullscreen) return <div className="h-dvh min-h-0 overflow-hidden">{children}</div>;

    const background = (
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
    );

    // Desktop navigation owns the collapse control. The header is a mobile
    // affordance only, so every desktop page keeps one uninterrupted field.
    const header = (
        <header className={cn("flex h-14 shrink-0 items-center gap-2 px-3 sm:px-4 lg:hidden", styles.oceanHeader, styles.oceanMobileHeader)} data-ocean-header data-ocean-surface="ambient">
            <button
                type="button"
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-[12px] text-[var(--ocean-air-text-muted)] transition hover:bg-[color-mix(in_srgb,var(--ocean-air-surface)_42%,transparent)] hover:text-[var(--ocean-air-text)]"
                onClick={() => setMobileNavOpen(true)}
                aria-label="打开导航菜单"
                title="导航菜单"
            >
                <Menu className="size-5" />
            </button>
            <Link href="/" className="inline-flex shrink-0 items-center" aria-label={siteTitle}>
                <SiteLogo logoUrl={site.logoUrl} className="size-6" />
            </Link>
        </header>
    );

    return (
        <OceanWorkspaceShell
            className={cn(styles.oceanWorkspace, "workspace-shell-ocean", oceanAirWorkspace && "workspace-shell-home")}
            background={background}
            sidebar={<AppSidebar activeToolSlug={tool?.slug} expanded={sidebarExpanded} onToggleExpanded={() => setSidebarExpanded((value) => !value)} />}
            header={header}
            mobileDrawer={<MobileNavDrawer open={mobileNavOpen} activeToolSlug={tool?.slug} onClose={() => setMobileNavOpen(false)} />}
            contentClassName="bg-transparent"
        >
            <OceanSpotlight className={styles.pageAtmosphere} radius={560} intensity={0.12} spotlightColor="var(--ocean-air-spotlight)" data-ocean-page-atmosphere aria-label="OceanWay 页面动态氛围">
                {children}
            </OceanSpotlight>
        </OceanWorkspaceShell>
    );
}
