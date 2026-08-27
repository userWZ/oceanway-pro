"use client";

import { CircleHelp, Home, Moon, Settings, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { SiteLogo } from "@/components/layout/site-logo";
import { OceanMobileDrawer } from "@/components/ocean";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import { navigationGroups, navigationTools, type NavigationToolSlug } from "@/constant/navigation-tools";
import { cn } from "@/lib/utils";
import { DEFAULT_SITE_TITLE, resolveSiteTitle } from "@/lib/site-brand";
import { usePublicSessionStore } from "@/stores/use-public-session-store";
import { useThemeStore } from "@/stores/use-theme-store";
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
    const theme = useThemeStore((state) => state.theme);
    const setTheme = useThemeStore((state) => state.setTheme);
    const homeActive = pathname === "/";
    const helpActive = pathname.startsWith("/help");
    const adminActive = pathname.startsWith("/admin");

    useEffect(() => {
        if (previousPathnameRef.current === pathname) return;
        previousPathnameRef.current = pathname;
        onClose();
    }, [onClose, pathname]);

    return (
        <OceanMobileDrawer
            title={
                <Link href="/" onClick={onClose} className="inline-flex min-w-0 items-center gap-2.5 text-base font-semibold leading-none" style={{ color: "var(--ocean-air-text)" }}>
                    <SiteLogo logoUrl={site.logoUrl} className="size-8" />
                    <span className="truncate" style={{ color: "var(--ocean-air-text)" }}>
                        OceanWay
                    </span>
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
                    homeActive ? "border-white/70 bg-white/45 font-medium shadow-sm dark:border-white/10 dark:bg-white/8" : "border-transparent text-[var(--ocean-air-text-muted)] hover:bg-white/30 hover:text-[var(--ocean-air-text)] dark:hover:bg-white/5",
                )}
                style={{ color: homeActive ? "var(--ocean-air-text)" : "var(--ocean-air-text-muted)" }}
                aria-current={homeActive ? "page" : undefined}
            >
                <Home className={cn("size-[18px] shrink-0", homeActive && "text-[var(--ocean-air-primary)]")} />
                <span className="min-w-0 flex-1 truncate" style={{ color: homeActive ? "var(--ocean-air-text)" : "var(--ocean-air-text-muted)" }}>
                    首页
                </span>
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
                                        className={cn("flex min-h-11 items-center gap-3 rounded-[14px] px-3 py-2.5 text-sm transition", active ? "bg-[var(--ocean-air-surface-soft)] font-medium" : "hover:bg-[var(--ocean-air-surface-soft)]")}
                                        style={{ color: active ? "var(--ocean-air-text)" : "var(--ocean-air-text-muted)" }}
                                        aria-current={active ? "page" : undefined}
                                    >
                                        <Icon className={cn("size-[18px] shrink-0", active && "text-[var(--ocean-air-primary)]")} />
                                        <span className="min-w-0 flex-1 truncate" style={{ color: active ? "var(--ocean-air-text)" : "var(--ocean-air-text-muted)" }}>
                                            {tool.label}
                                        </span>
                                        <span className={cn("size-1.5 rounded-full", active ? "bg-[var(--ocean-air-primary)]" : "bg-transparent")} />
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
                        className={cn("mb-1 flex min-h-11 items-center gap-3 rounded-[14px] px-3 py-2.5 text-sm transition", adminActive ? "bg-[var(--ocean-air-surface-soft)] font-medium" : "hover:bg-[var(--ocean-air-surface-soft)]")}
                        style={{ color: adminActive ? "var(--ocean-air-text)" : "var(--ocean-air-text-muted)" }}
                        aria-current={adminActive ? "page" : undefined}
                    >
                        <Settings className={cn("size-[18px] shrink-0", adminActive && "text-[var(--ocean-air-primary)]")} />
                        <span className="min-w-0 flex-1 truncate" style={{ color: adminActive ? "var(--ocean-air-text)" : "var(--ocean-air-text-muted)" }}>
                            管理后台
                        </span>
                    </Link>
                ) : null}
                <Link
                    href="/help"
                    prefetch
                    onMouseEnter={() => router.prefetch("/help")}
                    onFocus={() => router.prefetch("/help")}
                    onClick={onClose}
                    className={cn("flex min-h-11 items-center gap-3 rounded-[14px] px-3 py-2.5 text-sm transition", helpActive ? "bg-[var(--ocean-air-surface-soft)] font-medium" : "hover:bg-[var(--ocean-air-surface-soft)]")}
                    style={{ color: helpActive ? "var(--ocean-air-text)" : "var(--ocean-air-text-muted)" }}
                    aria-current={helpActive ? "page" : undefined}
                >
                    <CircleHelp className={cn("size-[18px] shrink-0", helpActive && "text-[var(--ocean-air-primary)]")} />
                    <span className="min-w-0 flex-1 truncate" style={{ color: helpActive ? "var(--ocean-air-text)" : "var(--ocean-air-text-muted)" }}>
                        帮助
                    </span>
                    <span className={cn("size-1.5 rounded-full", helpActive ? "bg-[var(--ocean-air-primary)]" : "bg-transparent")} />
                </Link>
                <AnimatedThemeToggler
                    theme={theme}
                    onThemeChange={setTheme}
                    className="mt-1 flex min-h-11 w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-sm text-[var(--ocean-air-text-muted)] transition hover:bg-[var(--ocean-air-surface-soft)] hover:text-[var(--ocean-air-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ocean-air-focus)_30%,transparent)]"
                    aria-label={theme === "dark" ? "切换到浅色主题" : "切换到深色主题"}
                    title={theme === "dark" ? "切换到浅色主题" : "切换到深色主题"}
                    data-mobile-theme-toggle="true"
                >
                    {theme === "dark" ? <Sun className="size-[18px] shrink-0" aria-hidden="true" /> : <Moon className="size-[18px] shrink-0" aria-hidden="true" />}
                    <span className="min-w-0 flex-1 text-left" style={{ color: "inherit" }}>
                        {theme === "dark" ? "浅色模式" : "深色模式"}
                    </span>
                </AnimatedThemeToggler>
            </div>
        </OceanMobileDrawer>
    );
}
