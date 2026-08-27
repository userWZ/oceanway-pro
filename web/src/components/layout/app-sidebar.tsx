"use client";

import { ChevronDown, ChevronRight, CircleHelp, Home, MoreHorizontal, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { SiteLogo } from "@/components/layout/site-logo";
import { OceanSidebar, OceanSidebarLink } from "@/components/ocean";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import { navigationTools, type NavigationToolSlug } from "@/constant/navigation-tools";
import { DEFAULT_SITE_TITLE, resolveSiteTitle } from "@/lib/site-brand";
import { cn } from "@/lib/utils";
import { userAvatarFallback } from "@/lib/user-avatar";
import { usePublicSessionStore } from "@/stores/use-public-session-store";
import { useThemeStore } from "@/stores/use-theme-store";
import { useUserStore } from "@/stores/use-user-store";

import responsiveStyles from "./app-sidebar.module.css";

const PRIMARY_TOOLS = [
    { slug: "canvas", label: "创作画布" },
    { slug: "assets", label: "素材库" },
    { slug: "drama", label: "项目" },
] as const;

const SECONDARY_SLUGS = new Set<NavigationToolSlug>(["create", "works", "my-prompts", "prompts", "community", "me"]);
const DEVELOPER_SLUGS = new Set<NavigationToolSlug>(["models", "keys", "usage"]);

export function AppSidebar({ activeToolSlug, expanded }: { activeToolSlug?: NavigationToolSlug; expanded: boolean }) {
    const pathname = usePathname();
    const router = useRouter();
    const [moreOpen, setMoreOpen] = useState(false);
    const site = usePublicSessionStore((state) => state.payload?.settings?.site) || { title: DEFAULT_SITE_TITLE, logoUrl: "/logo.svg" };
    const user = useUserStore((state) => state.user);
    const theme = useThemeStore((state) => state.theme);
    const setTheme = useThemeStore((state) => state.setTheme);
    const siteTitle = resolveSiteTitle(site.title);
    const homeActive = pathname === "/";
    const helpActive = pathname.startsWith("/help");
    const adminActive = pathname.startsWith("/admin");
    const accountName = user?.displayName || user?.username || "OceanWay 团队";
    const avatarFallback = userAvatarFallback(accountName);
    const avatarUrl = user?.avatarUrl?.trim();
    const primaryTools = PRIMARY_TOOLS.map((item) => ({ ...item, tool: navigationTools.find((tool) => tool.slug === item.slug)! }));
    const secondaryTools = navigationTools.filter((tool) => SECONDARY_SLUGS.has(tool.slug));
    const developerTools = navigationTools.filter((tool) => DEVELOPER_SLUGS.has(tool.slug));

    const sidebarWidthClass = expanded ? "w-[248px]" : "w-[76px]";
    const sidebarNavClass = "hide-scrollbar min-h-0 flex-1 overflow-y-auto";
    const brand = (
        <Link href="/" className={cn("flex h-[124px] shrink-0 items-center px-7", expanded ? "justify-start" : "justify-center px-2")} style={{ color: "var(--ocean-air-text)" }} aria-label={siteTitle} title={siteTitle}>
            <SiteLogo logoUrl={site.logoUrl} className="size-8 shrink-0" />
            {expanded ? (
                <span className="ml-3 min-w-0 truncate text-[17px] font-semibold tracking-[-0.018em]" style={{ color: "var(--ocean-air-text)" }}>
                    OceanWay
                </span>
            ) : null}
        </Link>
    );
    const navigation = (
        <div className={cn("py-3", expanded ? "px-3" : "px-2")}>
            <SidebarLink href="/" label="首页" icon={Home} active={homeActive} expanded={expanded} onPrefetch={() => router.prefetch("/")} />
            <div className="mt-3 space-y-2">
                {primaryTools.map(({ slug, label, tool }) => (
                    <SidebarLink key={slug} href={`/${slug}`} label={label} icon={tool.icon} active={activeToolSlug === slug} expanded={expanded} onPrefetch={() => router.prefetch(`/${slug}`)} />
                ))}
                {user?.role === "admin" ? <SidebarLink href="/admin" label="管理后台" icon={Settings} active={adminActive} expanded={expanded} onPrefetch={() => router.prefetch("/admin")} /> : null}
            </div>
            <div className="ocean-sidebar-divider mt-4 pt-3">
                {expanded ? <div className="mb-1 px-3 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ocean-air-text-quiet)]">开发者</div> : null}
                <div className="space-y-1">
                    {developerTools.map((tool) => (
                        <SidebarLink key={tool.slug} href={`/${tool.slug}`} label={tool.label} icon={tool.icon} active={activeToolSlug === tool.slug} expanded={expanded} compact onPrefetch={() => router.prefetch(`/${tool.slug}`)} />
                    ))}
                </div>
            </div>
            <div className="ocean-sidebar-divider mt-4 pt-3">
                <button
                    type="button"
                    className={cn(
                        "flex h-10 w-full items-center rounded-[14px] text-sm font-medium text-[var(--ocean-air-text-muted)] transition hover:bg-[color-mix(in_srgb,var(--ocean-air-surface)_35%,transparent)] hover:text-[var(--ocean-air-text)]",
                        expanded ? "gap-3 px-3" : "justify-center",
                    )}
                    onClick={() => setMoreOpen((value) => !value)}
                    aria-expanded={moreOpen}
                    aria-controls="workspace-more-tools"
                    title="更多工具"
                >
                    <MoreHorizontal className="size-[18px] shrink-0" />
                    {expanded ? (
                        <>
                            <span className="min-w-0 flex-1 text-left" style={{ color: "var(--ocean-air-text)" }}>
                                更多工具
                            </span>
                            <ChevronDown className={cn("size-4 transition-transform duration-300", moreOpen && "rotate-180")} />
                        </>
                    ) : null}
                </button>
                {moreOpen ? (
                    <div id="workspace-more-tools" className="mt-1.5 space-y-1">
                        {secondaryTools.map((tool) => (
                            <SidebarLink key={tool.slug} href={`/${tool.slug}`} label={tool.label} icon={tool.icon} active={activeToolSlug === tool.slug} expanded={expanded} compact onPrefetch={() => router.prefetch(`/${tool.slug}`)} />
                        ))}
                    </div>
                ) : null}
            </div>
        </div>
    );
    const footer = (
        <div className={cn("shrink-0", expanded ? "px-3 pb-3" : "px-2 pb-2")}>
            <div className={cn("mb-2 flex min-w-0 items-center", expanded ? "gap-1" : "justify-center")}>
                <Link
                    href="/help"
                    className={cn(
                        "flex min-h-10 min-w-0 flex-1 items-center rounded-[14px] text-sm font-medium transition",
                        expanded ? "gap-3 px-3" : "justify-center",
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
                {expanded ? (
                    <AnimatedThemeToggler
                        theme={theme}
                        onThemeChange={setTheme}
                        className="grid size-10 place-items-center rounded-[14px] text-[var(--ocean-air-text-muted)] transition hover:bg-[color-mix(in_srgb,var(--ocean-air-surface)_35%,transparent)] hover:text-[var(--ocean-air-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ocean-air-focus)_30%,transparent)] [&_svg]:size-4"
                        aria-label={theme === "dark" ? "切换到浅色主题" : "切换到深色主题"}
                        title={theme === "dark" ? "切换到浅色主题" : "切换到深色主题"}
                    />
                ) : null}
            </div>
            <div
                className={cn(
                    "ocean-sidebar-status rounded-[18px] border border-[var(--ocean-glass-control-edge)] bg-[color-mix(in_srgb,var(--ocean-air-surface)_20%,transparent)] shadow-[0_8px_20px_var(--ocean-air-shadow-soft)]",
                    expanded ? "p-3" : "flex justify-center p-2",
                )}
            >
                {expanded ? (
                    <div className="flex items-center gap-2.5 text-xs">
                        <span className="size-2 rounded-full bg-[var(--ocean-air-success)] shadow-[0_0_0_4px_color-mix(in_srgb,var(--ocean-air-success)_10%,transparent)]" />
                        <span>
                            <span className="block font-medium text-[var(--ocean-air-text)]">系统状态</span>
                            <span className="mt-0.5 block text-[11px] text-[var(--ocean-air-text-muted)]">全部服务运行正常</span>
                        </span>
                    </div>
                ) : (
                    <span className="size-2 rounded-full bg-[var(--ocean-air-success)] shadow-[0_0_0_4px_color-mix(in_srgb,var(--ocean-air-success)_10%,transparent)]" title="全部服务运行正常" />
                )}
            </div>
        </div>
    );
    const account = (
        <Link href={user ? "/profile" : "/login"} className={cn("ocean-sidebar-account relative flex min-h-[78px] shrink-0 items-center", expanded ? "gap-3 px-4" : "justify-center px-2")} style={{ color: "var(--ocean-air-text)" }}>
            {avatarUrl ? (
                <img src={avatarUrl} alt="" className="size-10 rounded-full object-cover" referrerPolicy="no-referrer" />
            ) : (
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--ocean-air-deep)] text-sm font-semibold text-[var(--ocean-air-on-primary)]">{avatarFallback}</span>
            )}
            {expanded ? (
                <>
                    <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-medium" style={{ color: "var(--ocean-air-text)" }}>
                            {accountName}
                        </span>
                        <span className="mt-1 block text-[10px]" style={{ color: "var(--ocean-air-text-muted)" }}>
                            {user?.hasActivePlan ? "专业版" : user ? "基础版" : "登录后继续"}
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
