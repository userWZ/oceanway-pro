"use client";

import { ChevronDown, ChevronRight, CircleHelp, Home, MoreHorizontal, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { SiteLogo } from "@/components/layout/site-logo";
import { navigationTools, type NavigationToolSlug } from "@/constant/navigation-tools";
import { DEFAULT_SITE_TITLE, resolveSiteTitle } from "@/lib/site-brand";
import { cn } from "@/lib/utils";
import { userAvatarFallback } from "@/lib/user-avatar";
import { usePublicSessionStore } from "@/stores/use-public-session-store";
import { useUserStore } from "@/stores/use-user-store";

const PRIMARY_TOOLS = [
    { slug: "canvas", label: "创作画布" },
    { slug: "assets", label: "素材库" },
    { slug: "drama", label: "项目" },
] as const;

const SECONDARY_SLUGS = new Set<NavigationToolSlug>(["create", "works", "my-prompts", "prompts", "community", "me"]);

export function AppSidebar({ activeToolSlug, expanded }: { activeToolSlug?: NavigationToolSlug; expanded: boolean }) {
    const pathname = usePathname();
    const router = useRouter();
    const [moreOpen, setMoreOpen] = useState(false);
    const site = usePublicSessionStore((state) => state.payload?.settings?.site) || { title: DEFAULT_SITE_TITLE, logoUrl: "/logo.svg" };
    const user = useUserStore((state) => state.user);
    const siteTitle = resolveSiteTitle(site.title);
    const homeActive = pathname === "/";
    const helpActive = pathname.startsWith("/help");
    const adminActive = pathname.startsWith("/admin");
    const accountName = user?.displayName || user?.username || "OceanWay 团队";
    const avatarFallback = userAvatarFallback(accountName);
    const avatarUrl = user?.avatarUrl?.trim();
    const primaryTools = PRIMARY_TOOLS.map((item) => ({ ...item, tool: navigationTools.find((tool) => tool.slug === item.slug)! }));
    const secondaryTools = navigationTools.filter((tool) => SECONDARY_SLUGS.has(tool.slug));

    return (
        <aside className={cn("liquid-glass relative z-30 my-8 ml-5 hidden h-[calc(100%-64px)] shrink-0 flex-col overflow-hidden rounded-[34px] text-[var(--ocean-air-text)] transition-[width] duration-300 lg:flex", expanded ? "w-[248px]" : "w-[76px]")}>
            <Link href="/" className={cn("flex h-[124px] shrink-0 items-center px-7", expanded ? "justify-start" : "justify-center px-2")} style={{ color: "var(--ocean-air-text)" }} aria-label={siteTitle} title={siteTitle}>
                <SiteLogo logoUrl={site.logoUrl} className="size-8 shrink-0" />
                {expanded ? (
                    <span className="ml-3 min-w-0 truncate text-[17px] font-[650] tracking-[-0.018em]" style={{ color: "var(--ocean-air-text)" }}>
                        OceanWay
                    </span>
                ) : null}
            </Link>

            <nav className={cn("hide-scrollbar min-h-0 flex-1 overflow-y-auto py-3", expanded ? "px-3" : "px-2")} aria-label="工作空间导航">
                <SidebarLink href="/" label="首页" icon={Home} active={homeActive} expanded={expanded} onPrefetch={() => router.prefetch("/")} />
                <div className="mt-3 space-y-2">
                    {primaryTools.map(({ slug, label, tool }) => (
                        <SidebarLink key={slug} href={`/${slug}`} label={label} icon={tool.icon} active={activeToolSlug === slug} expanded={expanded} onPrefetch={() => router.prefetch(`/${slug}`)} />
                    ))}
                    {user?.role === "admin" ? <SidebarLink href="/admin" label="管理后台" icon={Settings} active={adminActive} expanded={expanded} onPrefetch={() => router.prefetch("/admin")} /> : null}
                </div>

                <div className="mt-4 border-t border-[var(--ocean-air-border)] pt-3">
                    <button
                        type="button"
                        className={cn(
                            "flex h-10 w-full items-center rounded-[14px] text-sm font-medium text-[var(--ocean-air-text-muted)] transition hover:bg-white/35 hover:text-[var(--ocean-air-text)] dark:hover:bg-white/5",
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
            </nav>

            <div className={cn("shrink-0", expanded ? "px-3 pb-3" : "px-2 pb-2")}>
                <Link
                    href="/help"
                    className={cn(
                        "mb-2 flex min-h-10 items-center rounded-[14px] text-sm font-medium transition",
                        expanded ? "gap-3 px-3" : "justify-center",
                        helpActive ? "bg-white/48 text-[var(--ocean-air-text)] shadow-sm dark:bg-white/8" : "text-[var(--ocean-air-text-muted)] hover:bg-white/35 hover:text-[var(--ocean-air-text)] dark:hover:bg-white/5",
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

                <div className={cn("rounded-[20px] border border-white/55 bg-white/24 shadow-[inset_0_1px_0_rgba(255,255,255,.62)] dark:border-white/10 dark:bg-white/5", expanded ? "p-3" : "flex justify-center p-2")}>
                    {expanded ? (
                        <div className="flex items-center gap-2.5 text-xs">
                            <span className="size-2 rounded-full bg-[#34c759] shadow-[0_0_0_4px_rgba(52,199,89,.10)]" />
                            <span>
                                <span className="block font-medium text-[var(--ocean-air-text)]">系统状态</span>
                                <span className="mt-0.5 block text-[11px] text-[var(--ocean-air-text-muted)]">全部服务运行正常</span>
                            </span>
                        </div>
                    ) : (
                        <span className="size-2 rounded-full bg-[#34c759] shadow-[0_0_0_4px_rgba(52,199,89,.10)]" title="全部服务运行正常" />
                    )}
                </div>
            </div>

            <Link href={user ? "/profile" : "/login"} className={cn("flex min-h-[78px] shrink-0 items-center border-t border-[var(--ocean-air-border)]", expanded ? "gap-3 px-4" : "justify-center px-2")} style={{ color: "var(--ocean-air-text)" }}>
                {avatarUrl ? (
                    <img src={avatarUrl} alt="" className="size-10 rounded-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#34465b] text-sm font-semibold text-white">{avatarFallback}</span>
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
        </aside>
    );
}

function SidebarLink({ href, label, icon: Icon, active, expanded, compact = false, onPrefetch }: { href: string; label: string; icon: typeof Home; active: boolean; expanded: boolean; compact?: boolean; onPrefetch: () => void }) {
    return (
        <Link
            href={href}
            prefetch
            title={label}
            onMouseEnter={onPrefetch}
            onFocus={onPrefetch}
            className={cn(
                "group flex items-center rounded-[14px] border border-transparent text-sm font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200",
                compact ? "h-9" : "h-[48px]",
                expanded ? "gap-3 px-3" : "justify-center px-2",
                active
                    ? "border-white/70 bg-white/50 text-[var(--ocean-air-text)] shadow-[0_12px_30px_rgba(24,37,56,.10),inset_0_1px_0_rgba(255,255,255,.88)] dark:border-white/10 dark:bg-white/8"
                    : "text-[var(--ocean-air-text-muted)] hover:bg-white/35 hover:text-[var(--ocean-air-text)] dark:hover:bg-white/5",
            )}
            style={{ color: active ? "var(--ocean-air-text)" : "var(--ocean-air-text-muted)" }}
            aria-current={active ? "page" : undefined}
        >
            <Icon className={cn("size-[19px] shrink-0 transition-transform duration-300 group-hover:scale-105", active && "text-[var(--ocean-air-primary)]")} />
            {expanded ? (
                <span className="min-w-0 truncate" style={{ color: active ? "var(--ocean-air-text)" : "var(--ocean-air-text-muted)" }}>
                    {label}
                </span>
            ) : null}
        </Link>
    );
}
