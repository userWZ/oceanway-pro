"use client";

import { BookOpen, FolderPlus, RotateCcw, Search } from "lucide-react";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import { App, Input, Pagination, Select } from "antd";

import { OceanFilterBar, OceanGlassCard, OceanLoadingShell, OceanReveal, OceanStatusCluster, OceanUtilityControl } from "@/components/ocean";
import { Button, EmptyState } from "@/components/ui";
import { PromptCard } from "@/components/prompts/prompt-card";
import { PromptDetailDialog } from "@/components/prompts/prompt-detail-dialog";
import { usePromptPage } from "@/components/prompts/use-prompt-list";
import { useCopyText } from "@/hooks/use-copy-text";
import { useAssetStore } from "@/stores/use-asset-store";
import { ALL_PROMPTS_OPTION, type Prompt } from "@/services/api/prompts";

import styles from "./prompts-page.module.css";

const PAGE_SIZE = 16;

export default function PromptsPage() {
    const { message } = App.useApp();
    const [titleKeyword, setTitleKeyword] = useState("");
    const [selectedTag, setSelectedTag] = useState(ALL_PROMPTS_OPTION);
    const [selectedCategory, setSelectedCategory] = useState(ALL_PROMPTS_OPTION);
    const [page, setPage] = useState(1);
    const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null);
    const [selectedPromptPreviewUrl, setSelectedPromptPreviewUrl] = useState("");
    const scrollContainerRef = useRef<HTMLElement | null>(null);
    const listStartRef = useRef<HTMLElement | null>(null);
    const addAsset = useAssetStore((state) => state.addAsset);
    const copyText = useCopyText();
    const deferredKeyword = useDeferredValue(titleKeyword.trim());
    const {
        query,
        items: promptItems,
        tags: promptTags,
        categories: promptCategoryOptions,
        total: totalPrompts,
    } = usePromptPage({
        keyword: deferredKeyword,
        tag: selectedTag,
        category: selectedCategory,
        page,
        pageSize: PAGE_SIZE,
    });
    const hasFilters = Boolean(titleKeyword.trim()) || selectedTag !== ALL_PROMPTS_OPTION || selectedCategory !== ALL_PROMPTS_OPTION;

    useEffect(() => {
        if (query.isError) {
            message.error(query.error instanceof Error ? query.error.message : "获取提示词失败");
        }
    }, [message, query.error, query.isError]);

    const updateCategory = (value: string) => {
        setSelectedCategory(value);
        setPage(1);
    };

    const updateTag = (value: string) => {
        setSelectedTag(value);
        setPage(1);
    };

    const clearFilters = () => {
        setTitleKeyword("");
        setSelectedCategory(ALL_PROMPTS_OPTION);
        setSelectedTag(ALL_PROMPTS_OPTION);
        setPage(1);
    };

    const changePage = (value: number) => {
        setPage(value);
        requestAnimationFrame(() => listStartRef.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
    };

    const savePromptAsset = async (item: Prompt) => {
        try {
            await addAsset({ kind: "text", title: item.title, coverUrl: item.coverUrl, tags: item.tags, source: item.category, data: { content: item.prompt }, metadata: { source: "prompt-library", promptId: item.id, githubUrl: item.githubUrl || "" } });
            message.success("已加入我的素材");
        } catch (error) {
            message.error(error instanceof Error ? error.message : "素材保存失败");
        }
    };

    return (
        <main ref={scrollContainerRef} className={styles.page} data-ocean-page="prompts">
            <div className={styles.container}>
                <OceanReveal>
                    <header className={styles.header}>
                        <div className={styles.headingCopy}>
                            <div className={styles.eyebrow}>
                                <span className={styles.eyebrowIcon}>
                                    <BookOpen className="size-4" aria-hidden="true" />
                                </span>
                                灵感空间
                            </div>
                            <h1 className={styles.title}>提示词库</h1>
                            <p className={styles.description}>浏览公共提示词，复制使用或保存到我的素材，让成熟的创作方法可以继续复用。</p>
                        </div>
                        <OceanStatusCluster
                            className={styles.status}
                            label="提示词库状态"
                            items={[
                                { id: "library", label: "公共库", detail: query.isFetching ? "同步中" : `${totalPrompts} 条提示词`, tone: query.isError ? "danger" : query.isFetching ? "info" : "success", loading: query.isFetching },
                                { id: "actions", label: "使用方式", detail: "复制或保存到素材", tone: "neutral" },
                            ]}
                        />
                    </header>
                </OceanReveal>

                <OceanReveal delay={55}>
                    <OceanGlassCard as="section" variant="panel" className={styles.toolbar} aria-label="提示词筛选工具栏">
                        <div className={styles.toolbarHeading}>
                            <div className={styles.toolbarCopy}>
                                <p className={styles.toolbarLabel}>找到适合当前创作的起点</p>
                                <p className={styles.toolbarHint}>按标题、内容、分类或标签检索，筛选结果会保留在当前页面。</p>
                            </div>
                            <span className={styles.resultCount}>共 {totalPrompts} 条</span>
                        </div>
                        <div className={styles.filters}>
                            <Input
                                allowClear
                                className={styles.search}
                                prefix={<Search className="size-4" aria-hidden="true" />}
                                value={titleKeyword}
                                placeholder="搜索标题或提示词"
                                onChange={(event) => {
                                    setTitleKeyword(event.target.value);
                                    setPage(1);
                                }}
                                aria-label="搜索标题或提示词"
                            />
                            <OceanFilterBar className={styles.facetFilter} label="提示词分类" value={selectedCategory} onValueChange={updateCategory} options={promptCategoryOptions.map((category) => ({ label: category, value: category }))} />
                            <Select showSearch aria-label="提示词标签" className={styles.tagSelect} optionFilterProp="label" value={selectedTag} options={promptTags.map((tag) => ({ label: tag, value: tag }))} onChange={updateTag} />
                            <OceanUtilityControl className={styles.clearButton} icon={<RotateCcw />} label="清除" aria-label="清除提示词筛选" disabled={!hasFilters} onClick={clearFilters} />
                        </div>
                    </OceanGlassCard>
                </OceanReveal>

                <section ref={listStartRef} className={styles.resultSection} aria-live="polite" aria-labelledby="prompts-list-title" aria-busy={query.isFetching || undefined}>
                    <div className={styles.resultHeading}>
                        <div className={styles.resultCopy}>
                            <p className={styles.resultLabel}>公共提示词</p>
                            <h2 id="prompts-list-title" className={styles.sectionTitle}>
                                从一个清晰的方向开始
                            </h2>
                        </div>
                        <span className={styles.resultCount}>{promptItems.length ? `当前页 ${promptItems.length} 条` : "等待结果"}</span>
                    </div>
                    {query.isError ? (
                        <div className={styles.error} role="alert">
                            <span>{query.error instanceof Error ? query.error.message : "获取提示词失败"}</span>
                            <button type="button" className={styles.errorAction} onClick={() => void query.refetch()}>
                                重试
                            </button>
                        </div>
                    ) : null}
                    {query.isLoading ? (
                        <OceanGlassCard as="section" variant="panel" className={styles.stateCard} aria-label="提示词加载中">
                            <OceanLoadingShell label="正在加载提示词…" />
                        </OceanGlassCard>
                    ) : promptItems.length ? (
                        <div className={styles.grid}>
                            {promptItems.map((item, index) => (
                                <OceanReveal key={item.id} className={styles.cardReveal} delay={Math.min(index * 30, 180)}>
                                    <PromptCard
                                        item={item}
                                        onOpen={(previewUrl) => {
                                            setSelectedPrompt(item);
                                            setSelectedPromptPreviewUrl(previewUrl || "");
                                        }}
                                        onCopy={() => copyText(item.prompt, "提示词已复制")}
                                        extraAction={
                                            <Button variant="secondary" size="sm" leadingIcon={<FolderPlus />} onClick={() => savePromptAsset(item)}>
                                                加入我的素材
                                            </Button>
                                        }
                                    />
                                </OceanReveal>
                            ))}
                        </div>
                    ) : (
                        <OceanGlassCard as="section" variant="panel" className={styles.emptyCard}>
                            <EmptyState title="没有找到匹配的提示词" description="尝试清除搜索词，或切换分类和标签。" />
                        </OceanGlassCard>
                    )}
                    {totalPrompts > PAGE_SIZE ? (
                        <div className={styles.pagination}>
                            <Pagination current={page} pageSize={PAGE_SIZE} total={totalPrompts} showSizeChanger={false} showLessItems responsive onChange={changePage} />
                        </div>
                    ) : null}
                </section>
            </div>

            <PromptDetailDialog
                prompt={selectedPrompt}
                previewUrl={selectedPromptPreviewUrl}
                onClose={() => {
                    setSelectedPrompt(null);
                    setSelectedPromptPreviewUrl("");
                }}
                onCopy={(prompt) => copyText(prompt, "提示词已复制")}
                onSaveAsset={savePromptAsset}
            />
        </main>
    );
}
