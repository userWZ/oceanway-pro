"use client";

import { ChevronRight, CircleHelp } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { SiteLogo } from "@/components/layout/site-logo";
import { navigationGroups, navigationTools, type NavigationToolSlug } from "@/constant/navigation-tools";
import { cn } from "@/lib/utils";
import { DEFAULT_SITE_TITLE, resolveSiteTitle } from "@/lib/site-brand";
import { usePublicSessionStore } from "@/stores/use-public-session-store";

export function AppSidebar({ activeToolSlug, expanded }: { activeToolSlug?: NavigationToolSlug; expanded: boolean }) {
    const pathname = usePathname();
    const router = useRouter();
    const site = usePublicSessionStore((state) => state.payload?.settings?.site) || { title: DEFAULT_SITE_TITLE, logoUrl: "/logo.svg" };
    const siteTitle = resolveSiteTitle(site.title);
    const helpActive = pathname.startsWith("/help");

    return (
        <aside className={cn("hidden h-full shrink-0 flex-col border-r border-[var(--ocean-air-border)] bg-[var(--ocean-air-surface)] text-[var(--ocean-air-text)] transition-[width] duration-200 lg:flex", expanded ? "w-44" : "w-[72px]")}>
            <Link href="/" className={cn("flex h-16 shrink-0 items-center border-b border-[var(--ocean-air-border)] px-3", expanded ? "justify-start px-5" : "justify-center")} aria-label={siteTitle}>
                <SiteLogo logoUrl={site.logoUrl} className="size-8" />
                {expanded ? <span className="ml-3 min-w-0 truncate text-[15px] font-semibold">{siteTitle}</span> : null}
            </Link>

            <nav className={cn("hide-scrollbar min-h-0 flex-1 overflow-y-auto py-5", expanded ? "px-3" : "px-2")} aria-label="工作空间导航">
                {navigationGroups.map((group, groupIndex) => {
                    const tools = navigationTools.filter((tool) => tool.group === group.id);
                    return (
                        <div key={group.id} className={cn(groupIndex > 0 && "mt-[22px]")}>
                            {expanded ? <div className="mb-1.5 px-2 text-xs font-normal text-[var(--ocean-air-text-muted)]">{group.label}</div> : null}
                            <div className="space-y-1">
                                {tools.map((tool) => {
                                    const Icon = tool.icon;
                                    const active = tool.slug === activeToolSlug;
                                    const primary = "primary" in tool && tool.primary;
                                    return (
                                        <Link
                                            key={tool.slug}
                                            href={`/${tool.slug}`}
                                            prefetch
                                            title={tool.label}
                                            onMouseEnter={() => router.prefetch(`/${tool.slug}`)}
                                            onFocus={() => router.prefetch(`/${tool.slug}`)}
                                            className={cn(
                                                "group relative flex h-[42px] items-center rounded-lg px-2 text-sm font-medium transition-colors duration-150",
                                                expanded ? "justify-start gap-3 px-3" : "justify-center",
                                                active
                                                    ? "bg-[var(--ocean-air-surface-soft)] text-[var(--ocean-air-deep)] dark:text-[var(--ocean-air-text)]"
                                                    : primary
                                                      ? "text-[var(--ocean-air-text)] hover:bg-[var(--ocean-air-surface-soft)]"
                                                      : "text-[var(--ocean-air-text)] hover:bg-[var(--ocean-air-surface-soft)] hover:text-[var(--ocean-air-primary)]",
                                            )}
                                            aria-current={active ? "page" : undefined}
                                        >
                                            <Icon className={cn("size-[18px] shrink-0", active && "text-[var(--ocean-air-primary)]")} />
                                            {expanded ? <span className="min-w-0 truncate">{tool.label}</span> : null}
                                            {active ? <span className="absolute right-2.5 h-[18px] w-0.5 rounded-full bg-[var(--ocean-air-primary)]" /> : null}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </nav>

            <div className={cn("shrink-0 border-t border-[var(--ocean-air-border)]", expanded ? "px-3 pb-3 pt-3.5" : "p-2")}>
                <Link
                    href="/help"
                    prefetch
                    title="帮助"
                    onMouseEnter={() => router.prefetch("/help")}
                    onFocus={() => router.prefetch("/help")}
                    className={cn(
                        "relative flex min-h-[46px] items-center rounded-lg px-2 text-sm font-medium text-[var(--ocean-air-text)] transition-colors duration-150 hover:bg-[var(--ocean-air-surface-soft)] hover:text-[var(--ocean-air-primary)]",
                        expanded ? "justify-start gap-3 px-2" : "justify-center",
                        helpActive && "bg-[var(--ocean-air-surface-soft)] text-[var(--ocean-air-primary)]",
                    )}
                    aria-current={helpActive ? "page" : undefined}
                >
                    <CircleHelp className="size-[18px] shrink-0" />
                    {expanded ? (
                        <>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate">帮助</span>
                            </span>
                            <ChevronRight className="size-4 shrink-0 text-[var(--ocean-air-text-muted)]" />
                        </>
                    ) : null}
                    {helpActive ? <span className="absolute right-0 h-4 w-0.5 rounded-full bg-[var(--ocean-air-primary)]" /> : null}
                </Link>
            </div>
        </aside>
    );
}
