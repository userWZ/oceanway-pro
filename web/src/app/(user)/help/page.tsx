"use client";

import { Input, Select } from "antd";
import { ArrowUpRight, BookOpenText, CircleHelp, Clapperboard, ImagePlus, Images, Maximize2, Rocket, Search, ShieldCheck, Sparkles, Video, WalletCards, Wrench, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState, type CSSProperties } from "react";

import { OceanContentCard, OceanGlassCard, OceanReveal, OceanStatusCluster, OceanUtilityControl } from "@/components/ocean";

import { findHelpArticle, helpArticles, searchHelpArticles, type HelpArticleId } from "./help-content";
import { HelpFaqList, HelpFlow, HelpGuideSteps } from "./help-elements";
import styles from "./help-page.module.css";

const icons: Record<HelpArticleId, LucideIcon> = {
    start: Rocket,
    agent: Sparkles,
    image: ImagePlus,
    video: Video,
    canvas: Maximize2,
    drama: Clapperboard,
    assets: Images,
    prompts: BookOpenText,
    account: WalletCards,
    rights: ShieldCheck,
    troubleshooting: Wrench,
};

export default function HelpPage() {
    const [activeId, setActiveId] = useState<HelpArticleId>("start");
    const [query, setQuery] = useState("");
    const results = useMemo(() => searchHelpArticles(query), [query]);
    const activeArticle = findHelpArticle(activeId) || helpArticles[0];

    useEffect(() => {
        const requested = findHelpArticle(new URLSearchParams(window.location.search).get("section"));
        if (requested) setActiveId(requested.id);
    }, []);

    const selectArticle = (id: HelpArticleId) => {
        setActiveId(id);
        const url = new URL(window.location.href);
        url.searchParams.set("section", id);
        window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
        window.requestAnimationFrame(() => document.getElementById("help-article")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    };

    return (
        <main className={styles.page} data-ocean-page="help">
            <div className={styles.container}>
                <OceanReveal>
                    <OceanGlassCard as="section" variant="panel" className={styles.hero} aria-labelledby="help-page-title">
                        <header className={styles.heroHeader}>
                            <div className={styles.headingCopy}>
                                <div className={styles.eyebrow}>
                                    <span className={styles.eyebrowIcon}>
                                        <CircleHelp className="size-4" aria-hidden="true" />
                                    </span>
                                    用户帮助中心
                                </div>
                                <h1 id="help-page-title" className={styles.title}>
                                    从操作到交付，按真实流程完成创作
                                </h1>
                                <p className={styles.description}>选择一个任务，查看完整流程、逐步操作、结果处理和常见问题。</p>
                            </div>
                            <div className={styles.heroTools}>
                                <Input
                                    allowClear
                                    size="large"
                                    className={styles.search}
                                    prefix={<Search className="size-4" aria-hidden="true" />}
                                    placeholder="搜索功能、按钮或问题"
                                    value={query}
                                    onChange={(event) => setQuery(event.target.value)}
                                    aria-label="搜索帮助内容"
                                />
                                <OceanStatusCluster
                                    className={styles.status}
                                    label="帮助中心摘要"
                                    items={[
                                        { id: "topics", label: "帮助主题", detail: `${helpArticles.length} 个`, tone: "neutral" },
                                        { id: "active", label: "当前主题", detail: activeArticle.label, tone: "info" },
                                        { id: "format", label: "阅读结构", detail: "流程 · 教程 · FAQ", tone: "neutral" },
                                    ]}
                                />
                            </div>
                        </header>
                    </OceanGlassCard>
                </OceanReveal>

                {query.trim() ? (
                    <OceanReveal delay={55}>
                        <OceanGlassCard as="section" variant="card" className={styles.searchSurface} aria-label="帮助搜索结果">
                            <div className={styles.sectionHeading}>
                                <div>
                                    <p className={styles.sectionLabel}>快速定位</p>
                                    <h2 className={styles.sectionTitle}>搜索结果</h2>
                                </div>
                                <span className={styles.sectionMeta}>{results.length} 项</span>
                            </div>
                            {results.length ? (
                                <div className={styles.searchGrid}>
                                    {results.map((article, index) => {
                                        const Icon = icons[article.id];
                                        return (
                                            <OceanContentCard
                                                key={article.id}
                                                className={styles.searchCard}
                                                title={article.label}
                                                description={article.summary}
                                                media={
                                                    <span className={styles.resultIcon}>
                                                        <Icon className="size-4" aria-hidden="true" />
                                                    </span>
                                                }
                                                selected={activeId === article.id}
                                                interactive
                                                onOpen={() => selectArticle(article.id)}
                                                aria-label={`${article.label}：${article.title}`}
                                                style={{ "--ocean-search-order": index } as CSSProperties}
                                            />
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className={styles.emptySearch}>没有找到相关教程，尝试搜索“画布”“参考图”“订单”或“下载”。</div>
                            )}
                        </OceanGlassCard>
                    </OceanReveal>
                ) : null}

                <div className={styles.contentGrid}>
                    <OceanGlassCard as="aside" variant="sidebar" className={`${styles.navColumn} ${styles.navSurface}`} aria-label="帮助分类">
                        <div className={styles.navHeader}>
                            <p className={styles.navKicker}>帮助目录</p>
                            <p className={styles.navHint}>按创作阶段快速进入对应教程</p>
                        </div>
                        <nav className={styles.navList} aria-label="帮助分类">
                            {helpArticles.map((article) => {
                                const Icon = icons[article.id];
                                const active = article.id === activeId;
                                return (
                                    <OceanUtilityControl
                                        key={article.id}
                                        className={styles.navItem}
                                        icon={<Icon className="size-4" aria-hidden="true" />}
                                        label={article.label}
                                        active={active}
                                        onClick={() => selectArticle(article.id)}
                                        aria-current={active ? "page" : undefined}
                                    />
                                );
                            })}
                        </nav>
                        <div className={styles.navFooter}>
                            <span className={styles.navFooterIcon} aria-hidden="true">
                                <CircleHelp className="size-4" />
                            </span>
                            <span>遇到问题时，先查看对应功能的排查章节。</span>
                        </div>
                    </OceanGlassCard>

                    <div className={styles.articleColumn}>
                        <div className={styles.mobilePicker}>
                            <OceanGlassCard as="section" variant="card" className={styles.mobilePickerSurface} aria-label="帮助主题选择">
                                <label className={styles.mobilePickerLabel} htmlFor="help-mobile-section">
                                    选择教程
                                </label>
                                <Select id="help-mobile-section" className={styles.select} size="large" value={activeId} options={helpArticles.map((article) => ({ label: article.label, value: article.id }))} onChange={(value) => selectArticle(value)} />
                            </OceanGlassCard>
                        </div>

                        <OceanReveal delay={90}>
                            <OceanGlassCard as="section" variant="panel" id="help-article" role="article" className={styles.articleSurface}>
                                <ArticleHeader article={activeArticle} />

                                <section className={styles.articleSection}>
                                    <SectionHeading title="完整流程" description="先看清各阶段，再进入逐步操作。" />
                                    <HelpFlow steps={activeArticle.flow} />
                                </section>

                                <section className={styles.articleSection}>
                                    <SectionHeading title="详细教程" description="按顺序完成，每一步都包含检查项。" />
                                    <HelpGuideSteps steps={activeArticle.steps} />
                                </section>

                                <section className={`${styles.articleSection} ${styles.lastSection}`}>
                                    <SectionHeading title="常见问题" description="优先按当前功能的真实状态处理。" />
                                    <HelpFaqList faqs={activeArticle.faqs} />
                                </section>
                            </OceanGlassCard>
                        </OceanReveal>
                    </div>
                </div>
            </div>
        </main>
    );
}

function ArticleHeader({ article }: { article: (typeof helpArticles)[number] }) {
    const Icon = icons[article.id];
    return (
        <header className={styles.articleHeader}>
            <div className={styles.articleHeaderMain}>
                <span className={styles.articleIcon}>
                    <Icon className="size-5" aria-hidden="true" />
                </span>
                <div className={styles.articleHeadingCopy}>
                    <p className={styles.articleLabel}>{article.label}</p>
                    <h2 className={styles.articleTitle}>{article.title}</h2>
                    <p className={styles.articleSummary}>{article.summary}</p>
                </div>
            </div>
            {article.route ? (
                <Link href={article.route.href} className={styles.routeLink}>
                    {article.route.label}
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
            ) : null}
            <div className={styles.outcomes} aria-label="本教程完成后">
                {article.outcomes.map((outcome) => (
                    <div key={outcome} className={styles.outcome}>
                        <span className={styles.outcomeMark} aria-hidden="true" />
                        <span>{outcome}</span>
                    </div>
                ))}
            </div>
        </header>
    );
}

function SectionHeading({ title, description }: { title: string; description: string }) {
    return (
        <div className={styles.sectionHeading}>
            <h2 className={styles.sectionTitle}>{title}</h2>
            <p className={styles.sectionDescription}>{description}</p>
        </div>
    );
}
