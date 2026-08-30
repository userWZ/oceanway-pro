"use client";

import { useCallback, useEffect, useState } from "react";
import { App, Form, Input, Popconfirm, Table } from "antd";
import type { TableColumnsType } from "antd";
import { BookOpen, Copy, FolderPlus, Plus, Trash2 } from "lucide-react";

import { OceanDialog, OceanGlassCard, OceanLoadingShell, OceanReveal, OceanStatusCluster, OceanUtilityControl } from "@/components/ocean";
import { Button, EmptyState } from "@/components/ui";
import { useAssetStore } from "@/stores/use-asset-store";
import { useCopyText } from "@/hooks/use-copy-text";
import { createMyPrompt, deleteMyPrompt, listMyPrompts } from "@/services/api/my-prompts";
import type { Prompt } from "@/services/api/prompts";

import styles from "@/app/(user)/my-prompts/my-prompts-page.module.css";

const PAGE_SIZE = 8;

type PromptFormValue = {
    title: string;
    prompt: string;
    category?: string;
    tags?: string;
    coverUrl?: string;
    preview?: string;
};

export function MyPromptsPage() {
    const { message } = App.useApp();
    const [form] = Form.useForm<PromptFormValue>();
    const [items, setItems] = useState<Prompt[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [deletingId, setDeletingId] = useState("");
    const [createOpen, setCreateOpen] = useState(false);
    const copyText = useCopyText();
    const addAsset = useAssetStore((state) => state.addAsset);

    const loadPrompts = useCallback(
        async (targetPage: number) => {
            setLoading(true);
            try {
                const payload = await listMyPrompts({ page: targetPage, pageSize: PAGE_SIZE });
                setItems(payload.items);
                setTotal(payload.total);
            } catch (error) {
                message.error(error instanceof Error ? error.message : "获取我的提示词失败");
            } finally {
                setLoading(false);
            }
        },
        [message],
    );

    useEffect(() => {
        void loadPrompts(page);
    }, [loadPrompts, page]);

    const createPrompt = async (value: PromptFormValue) => {
        setSubmitting(true);
        try {
            await createMyPrompt({ ...value, tags: splitTags(value.tags) });
            form.resetFields();
            setCreateOpen(false);
            message.success("提示词已保存");
            if (page === 1) await loadPrompts(1);
            else setPage(1);
        } catch (error) {
            message.error(error instanceof Error ? error.message : "新增提示词失败");
        } finally {
            setSubmitting(false);
        }
    };

    const deletePrompt = async (id: string) => {
        setDeletingId(id);
        try {
            await deleteMyPrompt(id);
            message.success("提示词已删除");
            const targetPage = Math.min(page, Math.max(1, Math.ceil(Math.max(0, total - 1) / PAGE_SIZE)));
            if (targetPage === page) await loadPrompts(targetPage);
            else setPage(targetPage);
        } catch (error) {
            message.error(error instanceof Error ? error.message : "删除提示词失败");
        } finally {
            setDeletingId("");
        }
    };

    const savePromptAsset = async (item: Prompt) => {
        try {
            await addAsset({ kind: "text", title: item.title, coverUrl: item.coverUrl, tags: item.tags, source: item.category, data: { content: item.prompt }, metadata: { source: "my-prompts", promptId: item.id } });
            message.success("已加入我的素材");
        } catch (error) {
            message.error(error instanceof Error ? error.message : "素材保存失败");
        }
    };

    const columns: TableColumnsType<Prompt> = [
        {
            title: "标题",
            dataIndex: "title",
            render: (_, record) => (
                <div className="min-w-0">
                    <div className={styles.promptTitle}>{record.title}</div>
                    <div className={styles.promptExcerpt}>{record.prompt}</div>
                    <div className={styles.tagRail} aria-label="提示词标签">
                        {record.tags.map((tag) => (
                            <span key={tag} className={styles.tag}>
                                {tag}
                            </span>
                        ))}
                    </div>
                </div>
            ),
        },
        {
            title: "分类",
            dataIndex: "category",
            width: 120,
            responsive: ["md"],
            render: (value) => <span className={styles.categoryCell}>{value || "未分类"}</span>,
        },
        {
            title: "操作",
            width: 180,
            render: (_, record) => (
                <div className={styles.actions} aria-label={`${record.title} 操作`}>
                    <OceanUtilityControl icon={<Copy />} aria-label="复制提示词" title="复制提示词" onClick={() => copyText(record.prompt, "提示词已复制")} />
                    <OceanUtilityControl icon={<FolderPlus />} aria-label="加入我的素材" title="加入我的素材" onClick={() => savePromptAsset(record)} />
                    <Popconfirm title="删除提示词？" okText="删除" cancelText="取消" onConfirm={() => deletePrompt(record.id)}>
                        <OceanUtilityControl icon={<Trash2 />} aria-label="删除提示词" title="删除提示词" disabled={deletingId === record.id} />
                    </Popconfirm>
                </div>
            ),
        },
    ];

    return (
        <main className={styles.page} data-ocean-page="my-prompts">
            <div className={styles.container}>
                <OceanReveal>
                    <header className={styles.header}>
                        <div className={styles.headingCopy}>
                            <div className={styles.eyebrow}>
                                <span className={styles.eyebrowIcon}>
                                    <BookOpen className="size-4" aria-hidden="true" />
                                </span>
                                个人创作资产
                            </div>
                            <h1 className={styles.title}>我的提示词</h1>
                            <p className={styles.description}>保存自己的提示词记录，复制使用或沉淀到我的素材，让常用方法随时可回到创作流程。</p>
                        </div>
                        <OceanStatusCluster
                            className={styles.status}
                            label="我的提示词状态"
                            items={[
                                { id: "sync", label: "同步状态", detail: loading ? "同步中" : `${total} 条记录`, tone: loading ? "info" : "success", loading },
                                { id: "storage", label: "保存位置", detail: "仅属于当前账号", tone: "neutral" },
                            ]}
                        />
                    </header>
                </OceanReveal>

                <OceanReveal delay={55}>
                    <OceanGlassCard as="section" variant="panel" className={styles.surface} aria-label="我的提示词记录">
                        <div className={styles.surfaceHeader}>
                            <div className={styles.sectionCopy}>
                                <h2 className={styles.sectionTitle}>我的记录</h2>
                                <p className={styles.sectionHint}>可复制、加入素材或删除自己的提示词；公共提示词不会自动写入这里。</p>
                            </div>
                            <Button variant="primary" size="sm" leadingIcon={<Plus aria-hidden="true" />} onClick={() => setCreateOpen(true)}>
                                添加提示词
                            </Button>
                        </div>
                        {loading && !items.length ? (
                            <div className={styles.loadingCard}>
                                <OceanLoadingShell label="正在加载我的提示词…" />
                            </div>
                        ) : (
                            <div className={styles.tableViewport} aria-busy={loading || undefined}>
                                <Table
                                    rowKey="id"
                                    loading={loading}
                                    columns={columns}
                                    dataSource={items}
                                    tableLayout="fixed"
                                    pagination={{ current: page, pageSize: PAGE_SIZE, total, hideOnSinglePage: true, showSizeChanger: false, onChange: setPage }}
                                    locale={{ emptyText: <EmptyState title="还没有保存提示词" description="添加一条常用提示词后，它会出现在这里。" /> }}
                                />
                            </div>
                        )}
                    </OceanGlassCard>
                </OceanReveal>
            </div>
            <OceanDialog title="添加提示词" open={createOpen} footer={null} centered width={720} destroyOnHidden className={styles.dialog} onCancel={() => setCreateOpen(false)} afterClose={() => form.resetFields()}>
                <Form form={form} layout="vertical" onFinish={createPrompt} requiredMark={false} className={styles.form}>
                    <div className="grid gap-x-4 sm:grid-cols-2">
                        <Form.Item label="标题" name="title" rules={[{ required: true, message: "请输入标题" }]}>
                            <Input placeholder="例如：产品摄影主视觉" />
                        </Form.Item>
                        <Form.Item label="分类" name="category">
                            <Input placeholder="例如：商业海报" />
                        </Form.Item>
                        <Form.Item label="标签" name="tags">
                            <Input placeholder="用逗号分隔，例如：摄影, 电商, 写实" />
                        </Form.Item>
                        <Form.Item label="封面 URL" name="coverUrl">
                            <Input placeholder="可选，用于展示卡片封面" />
                        </Form.Item>
                    </div>
                    <Form.Item label="提示词内容" name="prompt" rules={[{ required: true, message: "请输入提示词内容" }]}>
                        <Input.TextArea rows={5} placeholder="输入完整提示词..." />
                    </Form.Item>
                    <Form.Item label="备注 / 预览" name="preview">
                        <Input.TextArea rows={2} placeholder="可选，记录使用场景、参考图说明或效果备注" />
                    </Form.Item>
                    <div className="flex justify-end gap-3">
                        <Button variant="secondary" onClick={() => setCreateOpen(false)}>
                            取消
                        </Button>
                        <Button variant="primary" type="submit" loading={submitting} leadingIcon={<Plus className="size-4" />}>
                            保存提示词
                        </Button>
                    </div>
                </Form>
            </OceanDialog>
        </main>
    );
}

function splitTags(value?: string) {
    return (value || "")
        .split(/[,，\n]/)
        .map((tag) => tag.trim())
        .filter(Boolean);
}
