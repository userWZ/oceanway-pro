"use client";

import { Button, Checkbox, Dropdown, Input, Modal } from "antd";
import { Check, CheckSquare2, Clock3, MessagesSquare, MoreHorizontal, Pencil, Plus, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import type { CreativeConversation } from "@/lib/creative-runtime-contract";
import { cn } from "@/lib/utils";

import styles from "../create-page.module.css";

type Props = {
    items: CreativeConversation[];
    activeId?: string;
    loading: boolean;
    onNew: () => void;
    onOpen: (id: string) => void;
    onRename: (id: string, title: string) => Promise<void>;
    onDelete: (ids: string[]) => Promise<void>;
    hasMore?: boolean;
    loadingMore?: boolean;
    onLoadMore?: () => void;
};

export function CreativeConversationList({ items, activeId, loading, onNew, onOpen, onRename, onDelete, hasMore, loadingMore, onLoadMore }: Props) {
    const [managing, setManaging] = useState(false);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [renaming, setRenaming] = useState<CreativeConversation>();
    const [deleteIds, setDeleteIds] = useState<string[]>([]);
    const [title, setTitle] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const selected = useMemo(() => new Set(selectedIds), [selectedIds]);
    const allSelected = Boolean(items.length) && selectedIds.length === items.length;

    useEffect(() => {
        const visibleIds = new Set(items.map((item) => item.id));
        setSelectedIds((current) => current.filter((id) => visibleIds.has(id)));
    }, [items]);

    const leaveManage = () => {
        setManaging(false);
        setSelectedIds([]);
    };

    const remove = async (ids: string[]) => {
        if (!ids.length || submitting) return false;
        setSubmitting(true);
        try {
            await onDelete(ids);
            if (ids.length > 1) leaveManage();
            return true;
        } catch {
            return false;
        } finally {
            setSubmitting(false);
        }
    };

    const saveTitle = async () => {
        const value = title.trim();
        if (!renaming || !value || submitting) return;
        setSubmitting(true);
        try {
            await onRename(renaming.id, value);
            setRenaming(undefined);
        } catch {
            return;
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className={cn("flex h-full min-h-0 flex-col", styles.panelSurface)}>
            <div className={cn("shrink-0 border-b px-3 py-3", styles.sectionRule)}>
                <button type="button" className={cn("flex h-9 w-full items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition", styles.primaryControl)} onClick={onNew}>
                    <Plus className="size-4 text-current" /> 新建对话
                </button>
            </div>

            <div className={cn("flex h-11 shrink-0 items-center justify-between gap-2 border-b px-3", styles.sectionRule)}>
                {managing ? (
                    <Checkbox checked={allSelected} indeterminate={selectedIds.length > 0 && !allSelected} onChange={(event) => setSelectedIds(event.target.checked ? items.map((item) => item.id) : [])}>
                        全选
                    </Checkbox>
                ) : (
                    <span className={cn("text-xs", styles.quietText)}>{items.length} 条对话</span>
                )}
                <button type="button" className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium transition", styles.glassControl)} onClick={() => (managing ? leaveManage() : setManaging(true))}>
                    {managing ? <X className="size-3.5" /> : <CheckSquare2 className="size-3.5" />}
                    {managing ? "退出管理" : "批量管理"}
                </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
                {loading ? <div className={cn("py-10 text-center text-sm", styles.quietText)}>正在读取...</div> : null}
                {!loading && !items.length ? <div className={cn("py-10 text-center text-sm", styles.quietText)}>暂无创作会话</div> : null}
                <div className="space-y-1.5">
                    {items.map((item) => {
                        const checked = selected.has(item.id);
                        return (
                            <div key={item.id} className={cn("group flex min-h-13 items-center gap-1 rounded-xl border px-1 transition", activeId === item.id ? styles.assetSelected : cn("border-transparent", styles.glassSubtle))}>
                                {renaming?.id === item.id ? (
                                    <div className="flex min-w-0 flex-1 items-center gap-2 px-2 py-2">
                                        <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", styles.softIcon)}>
                                            <MessagesSquare className="size-4" />
                                        </span>
                                        <Input
                                            value={title}
                                            maxLength={120}
                                            autoFocus
                                            className="min-w-0 flex-1"
                                            aria-label="对话标题"
                                            onChange={(event) => setTitle(event.target.value)}
                                            onPressEnter={() => void saveTitle()}
                                            onKeyDown={(event) => {
                                                if (event.key === "Escape") setRenaming(undefined);
                                            }}
                                        />
                                        <button type="button" className={cn("grid size-8 shrink-0 place-items-center rounded-lg transition", styles.glassControl)} aria-label="保存标题" title="保存标题" onClick={() => void saveTitle()}>
                                            <Check className="size-4" />
                                        </button>
                                        <button type="button" className={cn("grid size-8 shrink-0 place-items-center rounded-lg transition", styles.glassControl)} aria-label="取消修改" title="取消修改" onClick={() => setRenaming(undefined)}>
                                            <X className="size-4" />
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        {managing ? (
                                            <Checkbox className="ml-2 shrink-0" checked={checked} aria-label={`选择${item.title}`} onChange={() => setSelectedIds((current) => (checked ? current.filter((id) => id !== item.id) : [...current, item.id]))} />
                                        ) : null}
                                        <button
                                            type="button"
                                            className="flex min-w-0 flex-1 items-center gap-3 px-2 py-2 text-left"
                                            onClick={() => (managing ? setSelectedIds((current) => (checked ? current.filter((id) => id !== item.id) : [...current, item.id])) : onOpen(item.id))}
                                        >
                                            <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", styles.softIcon)}>
                                                <MessagesSquare className="size-4" />
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className={cn("block truncate text-sm font-medium", styles.neutralText)}>{item.title}</span>
                                                <span className={cn("mt-0.5 flex items-center gap-1 text-[11px]", styles.quietText)}>
                                                    <Clock3 className="size-3" /> {formatConversationTime(item.lastMessageAt)}
                                                </span>
                                            </span>
                                        </button>
                                        {!managing ? (
                                            <Dropdown
                                                trigger={["click"]}
                                                menu={{
                                                    items: [{ key: "rename", icon: <Pencil className="size-3.5" />, label: "重命名" }, { type: "divider" }, { key: "delete", danger: true, icon: <Trash2 className="size-3.5" />, label: "删除" }],
                                                    onClick: ({ key }) => {
                                                        if (key === "rename") {
                                                            setRenaming(item);
                                                            setTitle(item.title);
                                                        } else {
                                                            setDeleteIds([item.id]);
                                                        }
                                                    },
                                                }}
                                            >
                                                <button
                                                    type="button"
                                                    className={cn("grid size-8 shrink-0 place-items-center rounded-lg opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100", styles.glassControl)}
                                                    aria-label={`管理${item.title}`}
                                                    title="管理对话"
                                                >
                                                    <MoreHorizontal className="size-4" />
                                                </button>
                                            </Dropdown>
                                        ) : null}
                                    </>
                                )}
                            </div>
                        );
                    })}
                    {hasMore ? (
                        <Button type="text" block loading={loadingMore} onClick={onLoadMore}>
                            加载更多对话
                        </Button>
                    ) : null}
                </div>
            </div>

            {managing ? (
                <div className={cn("flex shrink-0 items-center gap-3 border-t px-4 py-3", styles.sectionRule, styles.panelSurface)}>
                    <span className={cn("min-w-0 flex-1 text-xs", styles.quietText)}>已选择 {selectedIds.length} 条</span>
                    <Button className={cn(styles.dangerControl)} icon={<Trash2 className="size-3.5" />} disabled={!selectedIds.length} loading={submitting} onClick={() => setDeleteIds(selectedIds)}>
                        批量删除
                    </Button>
                </div>
            ) : null}

            <Modal
                title={deleteIds.length > 1 ? `删除 ${deleteIds.length} 条对话？` : "删除这条对话？"}
                open={Boolean(deleteIds.length)}
                okText="删除"
                cancelText="取消"
                okButtonProps={{ danger: true }}
                confirmLoading={submitting}
                onOk={() =>
                    void remove(deleteIds).then((success) => {
                        if (success) setDeleteIds([]);
                    })
                }
                onCancel={() => setDeleteIds([])}
            >
                <p className={cn("text-sm", styles.mutedText)}>将永久删除消息、生成记录和仅由这些对话使用的媒体；仍被素材库、画布、短剧或作品引用的媒体会保留。</p>
            </Modal>
        </div>
    );
}

function formatConversationTime(value: number) {
    const date = new Date(value);
    const today = new Date();
    return date.toDateString() === today.toDateString() ? date.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }) : date.toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" });
}
