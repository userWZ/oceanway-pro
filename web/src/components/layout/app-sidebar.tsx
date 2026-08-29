"use client";

import { ChevronDown, ChevronRight, CircleHelp, Home, LogIn, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { SiteLogo } from "@/components/layout/site-logo";
import { OceanSidebar, OceanSidebarLink } from "@/components/ocean";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import { navigationTools, workspaceNavigationSections, workspaceNavigationToolLabels, type NavigationToolSlug } from "@/constant/navigation-tools";
import { DEFAULT_SITE_TITLE, resolveSiteTitle } from "@/lib/site-brand";
import { cn } from "@/lib/utils";
import { userAvatarFallback } from "@/lib/user-avatar";
import { usePublicSessionStore } from "@/stores/use-public-session-store";
import { useThemeStore } from "@/stores/use-theme-store";
import { useUserStore } from "@/stores/use-user-store";

import responsiveStyles from "./app-sidebar.module.css";

const MORE_SLUGS = new Set<NavigationToolSlug>(workspaceNavigationSections.find((section) => section.id === "more")?.slugs ?? []);

function toolForSlug(slug: NavigationToolSlug) {
    const tool = navigationTools.find((candidate) => candidate.slug === slug);
    if (!tool) throw new Error(`Unknown navigation tool: ${slug}`);
    return tool;
}

export function AppSidebar({ activeToolSlug, expanded, onToggleExpanded }: { activeToolSlug?: NavigationToolSlug; expanded: boolean; onToggleExpanded: () => void }) {
    const pathname = usePathname();
    const router = useRouter();
    const [moreOpen, setMoreOpen] = useState(() => Boolean(activeToolSlug && MORE_SLUGS.has(activeToolSlug)));
    const site = usePublicSessionStore((state) => state.payload?.settings?.site) || { title: DEFAULT_SITE_TITLE, logoUrl: "/logo.svg" };
    const sessionReady = usePublicSessionStore((state) => state.ready);
    const publicUser = usePublicSessionStore((state) => state.payload?.user);
    const databaseHealthy = usePublicSessionStore((state) => state.payload?.install?.database?.healthy);
    const storeUser = useUserStore((state) => state.user);
    // The server-rendered session can arrive before AuthUserHydrator's effect.
    // Prefer it over the anonymous placeholder so the footer never flashes a
    // sign-in CTA for an already authenticated user.
    const user = storeUser || publicUser || null;
    const theme = useThemeStore((state) => state.theme);
    const setTheme = useThemeStore((state) => state.setTheme);
    const siteTitle = resolveSiteTitle(site.title);
    const homeActive = pathname === "/";
    const helpActive = pathname.startsWith("/help");
    const adminActive = pathname.startsWith("/admin");
    const accountName = user?.displayName || user?.username || "创作者";
    const avatarFallback = user ? userAvatarFallback(accountName) : "";
    const avatarUrl = user?.avatarUrl?.trim();
    const serviceState = databaseHealthy === true ? "ready" : databaseHealthy === false ? "degraded" : "checking";
    const serviceLabel = serviceState === "ready" ? "服务状态正常" : serviceState === "degraded" ? "服务需要检查" : sessionReady ? "服务状态待确认" : "正在检查服务";

    useEffect(() => {
        if (activeToolSlug && MORE_SLUGS.has(activeToolSlug)) setMoreOpen(true);
    }, [activeToolSlug]);

    const toolLabel = (slug: NavigationToolSlug, fallback: string) => workspaceNavigationToolLabels[slug] || fallback;
    const workspaceSection = workspaceNavigationSections.find((section) => section.id === "workspace")!;
    const creationSection = workspaceNavigationSections.find((section) => section.id === "creation")!;
    const developerSection = workspaceNavigationSections.find((section) => section.id === "developer")!;
    const moreSection = workspaceNavigationSections.find((section) => section.id === "more")!;

    const sidebarWidthClass = expanded ? "w-[248px]" : "w-[76px]";
    const sidebarNavClass = "hide-scrollbar min-h-0 flex-1 overflow-y-auto";
    const brand = (
        <div className={cn("flex h-24 shrink-0 items-center", expanded ? "justify-between px-4" : "justify-center px-2")}>
            <Link href="/" className={cn("flex min-w-0 items-center", expanded ? "flex-1" : "justify-center")} style={{ color: "var(--ocean-air-text)" }} aria-label={siteTitle} title={siteTitle}>
                <SiteLogo logoUrl={site.logoUrl} className="size-8 shrink-0" />
                {expanded ? (
                    <span className="ml-3 min-w-0 truncate text-[17px] font-semibold tracking-[-0.018em]" style={{ color: "var(--ocean-air-text)" }}>
                        OceanWay
                    </span>
                ) : null}
            </Link>
            <button
                type="button"
                className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-[12px] text-[var(--ocean-air-text-muted)] transition hover:bg-[color-mix(in_srgb,var(--ocean-air-surface)_42%,transparent)] hover:text-[var(--ocean-air-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ocean-air-focus)_30%,transparent)]",
                    !expanded && "absolute right-1 top-2",
                )}
                onClick={onToggleExpanded}
                aria-label={expanded ? "收起侧边栏" : "展开侧边栏"}
                title={expanded ? "收起侧边栏" : "展开侧边栏"}
                aria-pressed={!expanded}
                data-sidebar-toggle
            >
                {expanded ? <PanelLeftClose className="size-[17px]" /> : <PanelLeftOpen className="size-[17px]" />}
            </button>
        </div>
    );
    const navigation = (
        <div className={cn("space-y-1 py-2", expanded ? "px-3" : "px-2")}>
            <div data-sidebar-section="workspace">
                <SidebarSectionLabel expanded={expanded}>{workspaceSection.label}</SidebarSectionLabel>
                <div className="space-y-1">
                    <SidebarLink href="/" label="首页" icon={Home} active={homeActive} expanded={expanded} compact onPrefetch={() => router.prefetch("/")} />
                    {workspaceSection.slugs.map((slug) => {
                        const tool = toolForSlug(slug);
                        return <SidebarLink key={slug} href={`/${slug}`} label={toolLabel(slug, tool.label)} icon={tool.icon} active={activeToolSlug === slug} expanded={expanded} compact onPrefetch={() => router.prefetch(`/${slug}`)} />;
                    })}
                </div>
            </div>

            <div data-sidebar-section="creation">
                <SidebarSectionLabel expanded={expanded}>{creationSection.label}</SidebarSectionLabel>
                <div className="space-y-1">
                    {creationSection.slugs.map((slug) => {
                        const tool = toolForSlug(slug);
                        return <SidebarLink key={slug} href={`/${slug}`} label={toolLabel(slug, tool.label)} icon={tool.icon} active={activeToolSlug === slug} expanded={expanded} compact onPrefetch={() => router.prefetch(`/${slug}`)} />;
                    })}
                </div>
            </div>

            <div data-sidebar-section="developer">
                <SidebarSectionLabel expanded={expanded}>{developerSection.label}</SidebarSectionLabel>
                <div className="space-y-1">
                    {developerSection.slugs.map((slug) => {
                        const tool = toolForSlug(slug);
                        return <SidebarLink key={slug} href={`/${slug}`} label={toolLabel(slug, tool.label)} icon={tool.icon} active={activeToolSlug === slug} expanded={expanded} compact onPrefetch={() => router.prefetch(`/${slug}`)} />;
                    })}
                </div>
            </div>

            <div data-sidebar-section="more">
                <button
                    type="button"
                    className={cn(
                        "flex h-8 w-full items-center rounded-[14px] text-sm font-medium text-[var(--ocean-air-text-muted)] transition hover:bg-[color-mix(in_srgb,var(--ocean-air-surface)_35%,transparent)] hover:text-[var(--ocean-air-text)]",
                        expanded ? "gap-3 px-3" : "justify-center",
                    )}
                    onClick={() => setMoreOpen((value) => !value)}
                    aria-expanded={moreOpen}
                    aria-controls="workspace-more-tools"
                    title={moreSection.label}
                >
                    <MoreHorizontal className="size-[18px] shrink-0" />
                    {expanded ? (
                        <>
                            <span className="min-w-0 flex-1 text-left" style={{ color: "var(--ocean-air-text-muted)" }}>
                                {moreSection.label}
                            </span>
                            <ChevronDown className={cn("size-4 transition-transform duration-300", moreOpen && "rotate-180")} />
                        </>
                    ) : null}
                </button>
                {moreOpen ? (
                    <div id="workspace-more-tools" className="space-y-1">
                        {moreSection.slugs.map((slug) => {
                            const tool = toolForSlug(slug);
                            return <SidebarLink key={slug} href={`/${slug}`} label={toolLabel(slug, tool.label)} icon={tool.icon} active={activeToolSlug === slug} expanded={expanded} compact onPrefetch={() => router.prefetch(`/${slug}`)} />;
                        })}
                    </div>
                ) : null}
            </div>
        </div>
    );
    const footer = (
        <div className={cn("shrink-0", expanded ? "px-3 pb-3" : "px-2 pb-2")} data-sidebar-footer>
            {user?.role === "admin" ? (
                <div className="mb-1">
                    <SidebarLink href="/admin" label="管理后台" icon={Settings} active={adminActive} expanded={expanded} compact onPrefetch={() => router.prefetch("/admin")} />
                </div>
            ) : null}
            <div className={cn("mb-2 flex min-w-0 items-center", expanded ? "gap-1" : "justify-center")} data-sidebar-utilities>
                <Link
                    href="/help"
                    className={cn(
                        "flex min-h-10 min-w-0 items-center rounded-[14px] text-sm font-medium transition",
                        expanded ? "flex-1 gap-3 px-3" : "size-10 justify-center px-0",
                        helpActive
                            ? "bg-[color-mix(in_srgb,var(--ocean-air-surface)_48%,transparent)] text-[var(--ocean-air-text)] shadow-sm"
                            : "text-[var(--ocean-air-text-muted)] hover:bg-[color-mix(in_srgb,var(--ocean-air-surface)_35%,transparent)] hover:text-[var(--ocean-air-text)]",
                    )}
                    style={{ color: helpActive ? "var(--ocean-air-text)" : "var(--ocean-air-text-muted)" }}
                    aria-current={helpActive ? "page" : undefined}
                >
                    <CircleHelp className={cn("size-[18px] shrink-0", helpActive && "text-[var(--ocean-air-primary)]")} />
                    {expanded ? (
                        <span className="flex-1" style={{ color: helpActive ? "var(--ocean-air-text)" : "var(--ocean-air-text-muted)" }}>
                            帮助
                        </span>
                    ) : null}
                </Link>
                <AnimatedThemeToggler
                    theme={theme}
                    onThemeChange={setTheme}
                    className={cn(
                        "grid size-10 shrink-0 place-items-center rounded-[14px] text-[var(--ocean-air-text-muted)] transition hover:bg-[color-mix(in_srgb,var(--ocean-air-surface)_35%,transparent)] hover:text-[var(--ocean-air-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ocean-air-focus)_30%,transparent)] [&_svg]:size-4",
                        !expanded && "size-10",
                    )}
                    aria-label={theme === "dark" ? "切换到浅色主题" : "切换到深色主题"}
                    title={theme === "dark" ? "切换到浅色主题" : "切换到深色主题"}
                    data-sidebar-theme-toggle
                />
            </div>
            <div
                className={cn("mb-1 flex min-h-7 items-center gap-2 rounded-[12px] px-3 text-[11px]", !expanded && "justify-center px-0")}
                role="status"
                aria-label={serviceLabel}
                aria-busy={!sessionReady}
                data-service-state={serviceState}
                data-sidebar-service
            >
                <span
                    className={cn(
                        "size-1.5 shrink-0 rounded-full",
                        serviceState === "ready" && "bg-[var(--ocean-air-success)]",
                        serviceState === "degraded" && "bg-[var(--ocean-air-warning)]",
                        serviceState === "checking" && "bg-[var(--ocean-air-text-quiet)]",
                    )}
                    aria-hidden="true"
                />
                {expanded ? <span className="truncate text-[var(--ocean-air-text-quiet)]">{serviceLabel}</span> : null}
            </div>
        </div>
    );
    const accountState = user ? "authenticated" : !sessionReady ? "checking" : "anonymous";
    const accountTitle = accountState === "checking" ? "检查登录状态" : user ? accountName : "登录 OceanWay";
    const accountSubtitle = accountState === "checking" ? "正在同步会话…" : user?.hasActivePlan ? "专业版" : user ? "基础版" : "登录后继续创作";
    const account = (
        <Link
            href={user ? "/profile" : "/login"}
            className={cn(
                "ocean-sidebar-account relative flex min-h-[70px] shrink-0 items-center transition-colors",
                expanded ? "gap-3 px-4" : "justify-center px-2",
                !user && sessionReady && "hover:bg-[color-mix(in_srgb,var(--ocean-air-surface)_35%,transparent)]",
            )}
            style={{ color: "var(--ocean-air-text)" }}
            title={accountTitle}
            aria-label={user ? `打开 ${accountName} 账户` : accountState === "checking" ? "正在检查登录状态" : "登录 OceanWay"}
            aria-busy={accountState === "checking"}
            data-auth-state={accountState}
            data-ocean-account
        >
            {user && avatarUrl ? (
                <img src={avatarUrl} alt="" className="size-9 rounded-full object-cover" referrerPolicy="no-referrer" />
            ) : user ? (
                <span className="grid size-9 shrink-0 place-items-center rounded-full border border-[var(--ocean-glass-control-edge)] bg-[var(--ocean-air-surface-strong)] text-xs font-semibold text-[var(--ocean-air-text)]">{avatarFallback}</span>
            ) : sessionReady ? (
                <span className="grid size-9 shrink-0 place-items-center rounded-full border border-[var(--ocean-glass-control-edge)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_42%,transparent)] text-[var(--ocean-air-text-muted)]">
                    <LogIn className="size-4" aria-hidden="true" />
                </span>
            ) : (
                <span className="size-9 shrink-0 rounded-full bg-[color-mix(in_srgb,var(--ocean-air-surface)_48%,transparent)]" aria-hidden="true" />
            )}
            {expanded ? (
                <>
                    <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-medium" style={{ color: "var(--ocean-air-text)" }}>
                            {accountTitle}
                        </span>
                        <span className="mt-1 flex items-center gap-1.5 text-[10px]" style={{ color: "var(--ocean-air-text-muted)" }}>
                            <span
                                className={cn("size-1.5 shrink-0 rounded-full", accountState === "authenticated" ? "bg-[var(--ocean-air-success)]" : accountState === "checking" ? "bg-[var(--ocean-air-warning)]" : "bg-[var(--ocean-air-text-quiet)]")}
                                aria-hidden="true"
                            />
                            <span className="truncate">{accountSubtitle}</span>
                        </span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-[var(--ocean-air-text-muted)]" />
                </>
            ) : null}
        </Link>
    );

    return (
        <OceanSidebar
            expanded={expanded}
            className={cn(responsiveStyles.desktopSidebar, "relative z-30 my-8 ml-5 h-[calc(100%-64px)] shrink-0 flex-col overflow-hidden rounded-[28px] text-[var(--ocean-air-text)] transition-[width] duration-300", sidebarWidthClass)}
            navClassName={sidebarNavClass}
            brand={brand}
            navigation={navigation}
            footer={footer}
            account={account}
        />
    );
}

function SidebarSectionLabel({ expanded, children }: { expanded: boolean; children: string }) {
    if (!expanded) return null;
    return <div className="px-3 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ocean-air-text-quiet)]">{children}</div>;
}

function SidebarLink({ href, label, icon: Icon, active, expanded, compact = false, onPrefetch }: { href: string; label: string; icon: typeof Home; active: boolean; expanded: boolean; compact?: boolean; onPrefetch: () => void }) {
    return (
        <OceanSidebarLink
            href={href}
            label={label}
            icon={Icon}
            active={active}
            expanded={expanded}
            compact={compact}
            renderLink={(props, content) => (
                <Link {...props} prefetch onMouseEnter={onPrefetch} onFocus={onPrefetch}>
                    {content}
                </Link>
            )}
        />
    );
}
