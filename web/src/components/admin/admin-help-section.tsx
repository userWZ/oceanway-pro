"use client";

import { Input, Select } from "antd";
import { Activity, ArrowRight, BookOpenCheck, Check, CircleAlert, Coins, DatabaseBackup, ExternalLink, Megaphone, PlugZap, Search, Settings2, ShieldCheck, ShoppingBag, Sparkles, Wrench, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";

import type { AdminSectionKey } from "@/components/admin/admin-sections";
import { cn } from "@/lib/utils";

import { adminHelpArticles, findAdminHelpArticle, searchAdminHelpArticles, type AdminHelpArticle, type AdminHelpArticleId, type AdminHelpLink } from "./admin-help-content";
import { adminHelpGuidance, type AdminHelpTroubleshooting } from "./admin-help-guidance";
import styles from "./admin-help-section.module.css";

const articleIcons: Record<AdminHelpArticleId, LucideIcon> = {
    "getting-started": Sparkles,
    operations: Activity,
    commerce: ShoppingBag,
    finance: Coins,
    models: PlugZap,
    system: Settings2,
    storage: DatabaseBackup,
    content: Megaphone,
    maintenance: ShieldCheck,
};

const articleIconClasses: Record<AdminHelpArticleId, string> = {
    "getting-started": styles.iconPrimary,
    operations: styles.iconInfo,
    commerce: styles.iconDanger,
    finance: styles.iconWarning,
    models: styles.iconAccent,
    system: styles.iconNeutral,
    storage: styles.iconSuccess,
    content: styles.iconWarm,
    maintenance: styles.iconSuccess,
};

export function AdminHelpSection({ onOpenSection }: { onOpenSection: (section: AdminSectionKey) => void }) {
    const [activeId, setActiveId] = useState<AdminHelpArticleId>(adminHelpArticles[0].id);
    const [query, setQuery] = useState("");
    const deferredQuery = useDeferredValue(query);
    const results = useMemo(() => searchAdminHelpArticles(deferredQuery), [deferredQuery]);
    const activeArticle = findAdminHelpArticle(activeId) || adminHelpArticles[0];
    const activeGuidance = adminHelpGuidance[activeArticle.id];

    const selectArticle = (id: AdminHelpArticleId) => {
        setActiveId(id);
        window.requestAnimationFrame(() => document.getElementById("admin-help-article")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    };

    return (
        <div className={cn("min-w-0", styles.root)} data-ocean-component="admin-help-section" data-ocean-surface="liquid-glass">
            <header className={cn("grid gap-4 pb-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,420px)] lg:items-end", styles.header)}>
                <div className="min-w-0">
                    <div className={cn("flex items-center gap-2 text-xs font-medium", styles.kicker)}>
                        <BookOpenCheck className={cn("size-4", styles.kickerIcon)} /> 管理员专属操作手册
                    </div>
                    <h2 className={cn("mt-2 text-xl font-semibold sm:text-2xl", styles.headerTitle)}>配置有顺序，操作有依据</h2>
                    <p className={cn("mt-2 max-w-3xl text-sm leading-6", styles.headerDescription)}>这里说明后台各项配置、日常运营和故障处理。普通用户的创作教程仍在前台帮助中心，两套文档互不混用。</p>
                </div>
                <Input
                    className={styles.search}
                    allowClear
                    size="large"
                    prefix={<Search className={cn("size-4", styles.searchIcon)} />}
                    placeholder="搜索配置、功能或问题"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    aria-label="搜索后台使用文档"
                />
            </header>

            {query.trim() ? (
                <section className={cn("py-4", styles.searchSection)} aria-label="后台文档搜索结果">
                    <div className="flex items-center justify-between gap-3">
                        <h3 className={cn("text-sm font-semibold", styles.sectionTitle)}>搜索结果</h3>
                        <span className={cn("text-xs", styles.count)}>{results.length} 项</span>
                    </div>
                    {results.length ? (
                        <div className="mt-3 grid min-w-0 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                            {results.map((article) => {
                                const Icon = articleIcons[article.id];
                                const active = activeId === article.id;
                                return (
                                    <button key={article.id} type="button" className={cn("flex min-w-0 items-start gap-3 px-3 py-3 text-left", styles.searchResult, active && styles.searchResultActive)} onClick={() => selectArticle(article.id)}>
                                        <Icon className={cn("mt-0.5 size-4 shrink-0", styles.searchResultIcon, active && styles.searchResultIconActive)} />
                                        <span className="min-w-0">
                                            <span className={cn("block text-sm font-medium", styles.searchResultTitle)}>{article.title}</span>
                                            <span className={cn("mt-1 line-clamp-2 block text-xs leading-5", styles.searchResultSummary)}>{article.summary}</span>
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    ) : (
                        <div className={cn("mt-3 px-4 py-8 text-center text-sm", styles.emptyState)}>没有找到相关后台说明，可尝试搜索“模型渠道”“优惠券”“Logo”“S3”或“退款”。</div>
                    )}
                </section>
            ) : null}

            <div className="grid min-w-0 gap-5 py-5 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-8">
                <aside className="hidden lg:block">
                    <nav className="sticky top-20 space-y-1" aria-label="后台文档目录">
                        {adminHelpArticles.map((article) => {
                            const Icon = articleIcons[article.id];
                            const active = article.id === activeId;
                            return (
                                <button
                                    key={article.id}
                                    type="button"
                                    className={cn("flex w-full min-w-0 items-start gap-3 px-3 py-2.5 text-left text-sm", styles.navItem, active && styles.navItemActive)}
                                    onClick={() => selectArticle(article.id)}
                                    aria-current={active ? "page" : undefined}
                                >
                                    <Icon className={cn("mt-0.5 size-4 shrink-0", styles.navIcon, active && styles.navIconActive)} />
                                    <span className="min-w-0 flex-1">
                                        <span className={cn("block text-[11px]", styles.navCategory)}>{article.category}</span>
                                        <span className={cn("mt-0.5 block break-words leading-5", styles.navTitle)}>{article.title}</span>
                                    </span>
                                </button>
                            );
                        })}
                    </nav>
                </aside>

                <main className="min-w-0">
                    <div className="mb-5 lg:hidden">
                        <label className={cn("mb-2 block text-xs font-medium", styles.mobileLabel)} htmlFor="admin-help-mobile-section">
                            选择后台说明
                        </label>
                        <Select
                            id="admin-help-mobile-section"
                            className={cn("w-full", styles.mobileSelect)}
                            size="large"
                            value={activeId}
                            options={adminHelpArticles.map((article) => ({ label: `${article.category} · ${article.title}`, value: article.id }))}
                            onChange={(value) => selectArticle(value)}
                        />
                    </div>

                    <article id="admin-help-article" className={cn("min-w-0 scroll-mt-20", styles.article)}>
                        <ArticleHeader article={activeArticle} />

                        <section className="mt-7 sm:mt-8">
                            <SectionHeading title="推荐操作顺序" description="按依赖顺序执行，每一步完成后再进入下一项。" />
                            <div className={styles.steps}>
                                {activeArticle.steps.map((step, index) => (
                                    <div key={step.title} className={cn("grid min-w-0 gap-3 py-4 sm:grid-cols-[36px_minmax(0,1fr)] sm:py-5", styles.step)}>
                                        <span className={cn("grid size-8 place-items-center text-xs font-semibold", styles.stepNumber)}>{String(index + 1).padStart(2, "0")}</span>
                                        <div className="min-w-0">
                                            <h4 className={cn("text-sm font-semibold sm:text-base", styles.stepTitle)}>{step.title}</h4>
                                            <p className={cn("mt-1 text-sm leading-6", styles.stepDescription)}>{step.description}</p>
                                            <StepGuidance actions={activeGuidance.stepActions[index]} checks={step.checks} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <section className="mt-8 grid min-w-0 gap-6 xl:grid-cols-2">
                            <div className="min-w-0">
                                <SectionHeading title="完成后检查" description="用于保存、发布或交接前复核。" />
                                <ul className={cn("space-y-2.5 pl-4 text-sm leading-6", styles.checkList)}>
                                    {activeArticle.checks.map((check) => (
                                        <li key={check} className="flex min-w-0 items-start gap-2.5">
                                            <Check className={cn("mt-1 size-4 shrink-0", styles.checkIcon)} />
                                            <span className={styles.bodyText}>{check}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            {activeArticle.warnings?.length ? (
                                <div className="min-w-0">
                                    <SectionHeading title="风险提示" description="高风险操作先留证据和恢复点。" />
                                    <ul className={cn("space-y-2.5 pl-4 text-sm leading-6", styles.warningList)}>
                                        {activeArticle.warnings.map((warning) => (
                                            <li key={warning} className="flex min-w-0 items-start gap-2.5">
                                                <CircleAlert className={cn("mt-1 size-4 shrink-0", styles.warningIcon)} />
                                                <span className={styles.bodyText}>{warning}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ) : null}
                        </section>

                        <TroubleshootingSection items={activeGuidance.troubleshooting} />

                        <section className="mt-8 pb-3 sm:mt-10 sm:pb-6">
                            <SectionHeading title="相关后台页面" description="从说明直接进入对应管理功能。" />
                            <div className="grid min-w-0 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                                {activeArticle.links.map((link) => (
                                    <AdminHelpTarget key={`${link.label}-${link.href || link.section}`} link={link} onOpenSection={onOpenSection} />
                                ))}
                            </div>
                        </section>
                    </article>
                </main>
            </div>
        </div>
    );
}

function StepGuidance({ actions, checks }: { actions: string[]; checks?: string[] }) {
    return (
        <div className={cn("mt-3 space-y-3", styles.guidance)}>
            <div className={cn("pl-3", styles.guidanceActions)}>
                <p className={cn("text-[11px] font-semibold", styles.guidanceLabel)}>具体操作</p>
                <ol className={cn("mt-2 space-y-2 text-xs leading-5", styles.guidanceList)}>
                    {actions.map((action, index) => (
                        <li key={action} className="flex min-w-0 items-start gap-2">
                            <span className={cn("mt-0.5 grid size-4 shrink-0 place-items-center text-[9px] font-semibold", styles.guidanceIndex)}>{index + 1}</span>
                            <span className={styles.bodyText}>{action}</span>
                        </li>
                    ))}
                </ol>
            </div>
            {checks?.length ? (
                <div className={styles.guidanceChecks}>
                    <p className={cn("text-[11px] font-semibold", styles.guidanceChecksLabel)}>完成标准</p>
                    <ul className={cn("mt-2 grid min-w-0 gap-2 text-xs leading-5 sm:grid-cols-2", styles.guidanceList)}>
                        {checks.map((check) => (
                            <li key={check} className="flex min-w-0 items-start gap-2">
                                <Check className={cn("mt-0.5 size-3.5 shrink-0", styles.checkIcon)} />
                                <span className={styles.bodyText}>{check}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            ) : null}
        </div>
    );
}

function TroubleshootingSection({ items }: { items: AdminHelpTroubleshooting[] }) {
    return (
        <section className="mt-8 sm:mt-10">
            <SectionHeading title="常见问题与处理" description="按现象逐项核对，避免在原因不明时反复改配置。" />
            <div className={styles.troubleshooting}>
                {items.map((item) => (
                    <article key={item.symptom} className={cn("grid min-w-0 gap-3 py-5 xl:grid-cols-[minmax(180px,0.7fr)_minmax(0,1.3fr)] xl:gap-8", styles.trouble)}>
                        <div className="min-w-0">
                            <div className={cn("flex items-center gap-2 text-[11px] font-semibold", styles.troubleLabel)}>
                                <Wrench className="size-3.5" /> 故障现象
                            </div>
                            <h4 className={cn("mt-1.5 text-sm font-semibold leading-6", styles.troubleSymptom)}>{item.symptom}</h4>
                        </div>
                        <div className={cn("min-w-0 space-y-3 text-sm leading-6", styles.troubleBody)}>
                            <p>
                                <span className={cn("font-semibold", styles.troubleCause)}>可能原因：</span>
                                {item.cause}
                            </p>
                            <div>
                                <p className={cn("text-xs font-semibold", styles.troubleActionLabel)}>处理办法</p>
                                <ul className={cn("mt-1.5 space-y-1.5", styles.troubleActionList)}>
                                    {item.actions.map((action) => (
                                        <li key={action} className="flex min-w-0 items-start gap-2">
                                            <ArrowRight className={cn("mt-1.5 size-3.5 shrink-0", styles.troubleActionIcon)} />
                                            <span className={styles.bodyText}>{action}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            {item.caution ? (
                                <p className={cn("flex min-w-0 items-start gap-2 pl-3 text-xs", styles.caution)}>
                                    <CircleAlert className={cn("mt-1 size-3.5 shrink-0", styles.cautionIcon)} />
                                    <span>{item.caution}</span>
                                </p>
                            ) : null}
                        </div>
                    </article>
                ))}
            </div>
        </section>
    );
}

function ArticleHeader({ article }: { article: AdminHelpArticle }) {
    const Icon = articleIcons[article.id];
    return (
        <header className={cn("pb-6", styles.articleHeader)}>
            <div className="flex min-w-0 items-start gap-3">
                <span className={cn("grid size-10 shrink-0 place-items-center", styles.articleIcon, articleIconClasses[article.id])}>
                    <Icon className="size-5" />
                </span>
                <div className="min-w-0">
                    <p className={cn("text-xs font-medium", styles.articleCategory)}>{article.category}</p>
                    <h3 className={cn("mt-1 text-xl font-semibold sm:text-2xl", styles.articleTitle)}>{article.title}</h3>
                    <p className={cn("mt-2 max-w-4xl text-sm leading-6", styles.articleSummary)}>{article.summary}</p>
                </div>
            </div>
            <div className={cn("mt-5 pl-4", styles.objective)}>
                <p className={cn("text-[11px] font-semibold tracking-[0.12em]", styles.objectiveLabel)}>管理目标</p>
                <p className={cn("mt-1.5 max-w-5xl text-sm leading-6", styles.objectiveText)}>{article.purpose}</p>
            </div>
        </header>
    );
}

function AdminHelpTarget({ link, onOpenSection }: { link: AdminHelpLink; onOpenSection: (section: AdminSectionKey) => void }) {
    const className = cn("group flex min-w-0 items-center justify-between gap-3 px-3 py-3 text-left", styles.target);
    const content = (
        <>
            <span className="min-w-0">
                <span className={cn("block truncate text-sm font-medium", styles.targetTitle)}>{link.label}</span>
                <span className={cn("mt-0.5 block truncate text-xs", styles.targetDescription)}>{link.description}</span>
            </span>
            <ExternalLink className={cn("size-3.5 shrink-0", styles.targetIcon)} />
        </>
    );

    if (link.section) {
        return (
            <button type="button" className={className} onClick={() => onOpenSection(link.section)}>
                {content}
            </button>
        );
    }

    return (
        <Link href={link.href} className={className}>
            {content}
        </Link>
    );
}

function SectionHeading({ title, description }: { title: string; description: string }) {
    return (
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <h3 className={cn("text-base font-semibold sm:text-lg", styles.sectionHeadingTitle)}>{title}</h3>
            <p className={cn("text-xs", styles.sectionHeadingDescription)}>{description}</p>
        </div>
    );
}
