"use client";

import { ChevronDown, CircleHelp, Home, LogIn, Moon, Settings, Sun, UserCircle } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { SiteLogo } from "@/components/layout/site-logo";
import { OceanMobileDrawer } from "@/components/ocean";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import { navigationTools, workspaceNavigationSections, workspaceNavigationToolLabels, type NavigationToolSlug } from "@/constant/navigation-tools";
import { cn } from "@/lib/utils";
import { DEFAULT_SITE_TITLE, resolveSiteTitle } from "@/lib/site-brand";
import { usePublicSessionStore } from "@/stores/use-public-session-store";
import { useThemeStore } from "@/stores/use-theme-store";
import { useUserStore } from "@/stores/use-user-store";

import shellStyles from "./app-workspace-shell.module.css";

type MobileNavDrawerProps = {
    open: boolean;
    activeToolSlug?: NavigationToolSlug;
    onClose: () => void;
};

const MOBILE_MORE_SECTION = workspaceNavigationSections.find((section) => section.id === "more")!;
const MOBILE_MORE_SLUGS = new Set<NavigationToolSlug>(MOBILE_MORE_SECTION.slugs);

export function MobileNavDrawer({ open, activeToolSlug, onClose }: MobileNavDrawerProps) {
    const pathname = usePathname();
    const router = useRouter();
    const previousPathnameRef = useRef(pathname);
    const site = usePublicSessionStore((state) => state.payload?.settings?.site) || { title: DEFAULT_SITE_TITLE, logoUrl: "/logo.svg" };
    const siteTitle = resolveSiteTitle(site.title);
    const sessionReady = usePublicSessionStore((state) => state.ready);
    const publicUser = usePublicSessionStore((state) => state.payload?.user);
    const storeUser = useUserStore((state) => state.user);
    const user = storeUser || publicUser || null;
    const theme = useThemeStore((state) => state.theme);
    const setTheme = useThemeStore((state) => state.setTheme);
    const homeActive = pathname === "/";
    const helpActive = pathname.startsWith("/help");
    const adminActive = pathname.startsWith("/admin");
    const moreSection = MOBILE_MORE_SECTION;
    const [moreOpen, setMoreOpen] = useState(() => Boolean(activeToolSlug && MOBILE_MORE_SLUGS.has(activeToolSlug)));
    const accountState = user ? "authenticated" : !sessionReady ? "checking" : "anonymous";
    const accountName = user?.displayName || user?.username || "创作者";
    const accountTitle = accountState === "checking" ? "检查登录状态" : user ? accountName : "登录 OceanWay";
    const accountSubtitle = accountState === "checking" ? "正在同步会话…" : user?.hasActivePlan ? "专业版" : user ? "基础版" : "登录后继续创作";

    useEffect(() => {
        if (activeToolSlug && MOBILE_MORE_SLUGS.has(activeToolSlug)) setMoreOpen(true);
    }, [activeToolSlug]);

    useEffect(() => {
        if (previousPathnameRef.current === pathname) return;
        previousPathnameRef.current = pathname;
        onClose();
    }, [onClose, pathname]);

    return (
        <OceanMobileDrawer
            title={
                <Link href="/" onClick={onClose} className="inline-flex min-w-0 items-center gap-2.5 text-base font-semibold leading-none" style={{ color: "var(--ocean-air-text)" }} aria-label={siteTitle}>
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
            className={cn("ocean-liquid-drawer lg:hidden", shellStyles.drawerSurface)}
            data-ocean-mobile-nav
            styles={{
                header: { borderBottomColor: "var(--ocean-air-border)", minHeight: 68, padding: "14px 18px" },
                body: { padding: "14px 16px 20px" },
                section: { background: "var(--ocean-glass-strong)", backdropFilter: "blur(24px) saturate(1.12)", WebkitBackdropFilter: "blur(24px) saturate(1.12)", borderRadius: "0 24px 24px 0" },
            }}
        >
            <div data-sidebar-section="workspace">
                <div className="mb-1 px-3 text-[11px] font-medium text-[var(--ocean-air-text-muted)]">工作台</div>
                <div className="space-y-1">
                    <MobileNavItem href="/" label="首页" icon={Home} active={homeActive} onClose={onClose} onPrefetch={() => router.prefetch("/")} />
                    {workspaceNavigationSections[0].slugs.map((slug) => {
                        const tool = navigationTools.find((candidate) => candidate.slug === slug)!;
                        return <MobileNavItem key={slug} href={`/${slug}`} label={workspaceNavigationToolLabels[slug] || tool.label} icon={tool.icon} active={activeToolSlug === slug} onClose={onClose} onPrefetch={() => router.prefetch(`/${slug}`)} />;
                    })}
                </div>
            </div>
            {workspaceNavigationSections.slice(1, 3).map((section) => (
                <div key={section.id} className="mt-5" data-sidebar-section={section.id}>
                    <div className="mb-1 px-3 text-[11px] font-medium text-[var(--ocean-air-text-muted)]">{section.label}</div>
                    <div className="space-y-1">
                        {section.slugs.map((slug) => {
                            const tool = navigationTools.find((candidate) => candidate.slug === slug)!;
                            return <MobileNavItem key={slug} href={`/${slug}`} label={workspaceNavigationToolLabels[slug] || tool.label} icon={tool.icon} active={activeToolSlug === slug} onClose={onClose} onPrefetch={() => router.prefetch(`/${slug}`)} />;
                        })}
                    </div>
                </div>
            ))}
            <div className="mt-5 border-t border-[var(--ocean-air-border)] pt-4" data-sidebar-section="more">
                <button
                    type="button"
                    className="flex min-h-11 w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-sm text-[var(--ocean-air-text-muted)] transition hover:bg-[var(--ocean-air-surface-soft)] hover:text-[var(--ocean-air-text)]"
                    onClick={() => setMoreOpen((value) => !value)}
                    aria-expanded={moreOpen}
                    aria-controls="mobile-more-tools"
                >
                    <span className="grid size-[18px] shrink-0 place-items-center rounded-full border border-[var(--ocean-air-border)]">
                        <ChevronDown className={cn("size-3.5 transition-transform", moreOpen && "rotate-180")} />
                    </span>
                    <span className="min-w-0 flex-1 text-left">更多</span>
                </button>
                {moreOpen ? (
                    <div id="mobile-more-tools" className="mt-1 space-y-1">
                        {moreSection.slugs.map((slug) => {
                            const tool = navigationTools.find((candidate) => candidate.slug === slug)!;
                            return <MobileNavItem key={slug} href={`/${slug}`} label={workspaceNavigationToolLabels[slug] || tool.label} icon={tool.icon} active={activeToolSlug === slug} onClose={onClose} onPrefetch={() => router.prefetch(`/${slug}`)} />;
                        })}
                    </div>
                ) : null}
            </div>
            <div className="mt-5 border-t border-border pt-4" data-sidebar-footer>
                <Link
                    href={user ? "/profile" : "/login"}
                    prefetch
                    onMouseEnter={() => router.prefetch(user ? "/profile" : "/login")}
                    onFocus={() => router.prefetch(user ? "/profile" : "/login")}
                    onClick={onClose}
                    className="mb-1 flex min-h-12 items-center gap-3 rounded-[14px] border border-transparent px-3 py-2.5 text-sm transition hover:bg-[var(--ocean-air-surface-soft)]"
                    style={{ color: "var(--ocean-air-text)" }}
                    title={accountTitle}
                    aria-label={user ? `打开 ${accountName} 账户` : accountState === "checking" ? "正在检查登录状态" : "登录 OceanWay"}
                    aria-busy={accountState === "checking"}
                    data-auth-state={accountState}
                    data-ocean-account
                >
                    <span className={cn("grid size-8 shrink-0 place-items-center rounded-full border border-[var(--ocean-air-border)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_42%,transparent)]", "text-[var(--ocean-air-text-muted)]")}>
                        {accountState === "checking" ? (
                            <span className="size-3.5 rounded-full bg-[color-mix(in_srgb,var(--ocean-air-surface)_70%,transparent)]" aria-hidden="true" />
                        ) : user ? (
                            <UserCircle className="size-4" aria-hidden="true" />
                        ) : (
                            <LogIn className="size-4" aria-hidden="true" />
                        )}
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{accountTitle}</span>
                        <span className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-[var(--ocean-air-text-muted)]">
                            <span
                                className={cn("size-1.5 shrink-0 rounded-full", accountState === "authenticated" ? "bg-[var(--ocean-air-success)]" : accountState === "checking" ? "bg-[var(--ocean-air-warning)]" : "bg-[var(--ocean-air-text-quiet)]")}
                                aria-hidden="true"
                            />
                            <span className="truncate">{accountSubtitle}</span>
                        </span>
                    </span>
                </Link>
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

function MobileNavItem({ href, label, icon: Icon, active, onClose, onPrefetch }: { href: string; label: string; icon: typeof Home; active: boolean; onClose: () => void; onPrefetch: () => void }) {
    return (
        <Link
            href={href}
            prefetch
            onMouseEnter={onPrefetch}
            onFocus={onPrefetch}
            onClick={onClose}
            className={cn("flex min-h-10 items-center gap-3 rounded-[14px] px-3 py-2 text-sm transition", active ? "bg-[var(--ocean-air-surface-soft)] font-medium" : "hover:bg-[var(--ocean-air-surface-soft)]")}
            style={{ color: active ? "var(--ocean-air-text)" : "var(--ocean-air-text-muted)" }}
            aria-current={active ? "page" : undefined}
        >
            <Icon className={cn("size-[18px] shrink-0", active && "text-[var(--ocean-air-primary)]")} aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate" style={{ color: active ? "var(--ocean-air-text)" : "var(--ocean-air-text-muted)" }}>
                {label}
            </span>
            <span className={cn("size-1.5 rounded-full", active ? "bg-[var(--ocean-air-primary)]" : "bg-transparent")} aria-hidden="true" />
        </Link>
    );
}
