"use client";

import { Check, Download, LoaderCircle, Pencil, Share2, Trash2, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { App, Input } from "antd";
import { useState } from "react";

import { OceanGlassCard, OceanUtilityControl } from "@/components/ocean";
import { cn } from "@/lib/utils";

import { useCanvasStore, type CanvasProjectSummary } from "../stores/use-canvas-store";
import { useCanvasUiStore } from "../stores/use-canvas-ui-store";
import { exportCanvasProjects } from "../utils/canvas-export";
import styles from "../canvas-list.module.css";

export function CanvasProjectCard({ project }: { project: CanvasProjectSummary }) {
    const { message } = App.useApp();
    const router = useRouter();
    const searchParams = useSearchParams();
    const renameProject = useCanvasStore((state) => state.renameProject);
    const loadProject = useCanvasStore((state) => state.loadProject);
    const [exporting, setExporting] = useState(false);
    const selectedIds = useCanvasUiStore((state) => state.selectedProjectIds);
    const editingId = useCanvasUiStore((state) => state.editingProjectId);
    const editingTitle = useCanvasUiStore((state) => state.editingProjectTitle);
    const startEditing = useCanvasUiStore((state) => state.startEditingProject);
    const setEditingTitle = useCanvasUiStore((state) => state.setEditingProjectTitle);
    const stopEditing = useCanvasUiStore((state) => state.stopEditingProject);
    const toggleSelected = useCanvasUiStore((state) => state.toggleSelectedProjectId);
    const setDeleteIds = useCanvasUiStore((state) => state.setDeleteProjectIds);
    const editing = editingId === project.id;
    const selected = selectedIds.includes(project.id);
    const open = () => router.push(`/canvas/${project.id}${searchParams.toString() ? `?${searchParams.toString()}` : ""}`);
    const saveTitle = () => {
        renameProject(project.id, editingTitle);
        stopEditing();
    };
    const exportProject = async () => {
        if (exporting) return;
        setExporting(true);
        try {
            const detail = await loadProject(project.id);
            await exportCanvasProjects([detail]);
        } catch (error) {
            message.error(error instanceof Error ? error.message : "画布导出失败");
        } finally {
            setExporting(false);
        }
    };

    return (
        <OceanGlassCard as="section" variant="card" interactive role="article" aria-label={`画布 ${project.title}`} className={cn(styles.card, selected && styles.selected)} onClick={() => !editing && open()}>
            <div className={styles.cardHeader}>
                <input type="checkbox" checked={selected} onClick={(event) => event.stopPropagation()} onChange={(event) => toggleSelected(project.id, event.target.checked)} className={styles.checkbox} aria-label={`选择 ${project.title}`} />
                {editing ? (
                    <Input className={styles.renameInput} value={editingTitle} onClick={(event) => event.stopPropagation()} onChange={(event) => setEditingTitle(event.target.value)} onKeyDown={(event) => event.key === "Enter" && saveTitle()} autoFocus />
                ) : (
                    <button
                        type="button"
                        className={styles.titleButton}
                        onClick={(event) => {
                            event.stopPropagation();
                            open();
                        }}
                    >
                        <h2 className={styles.cardTitle}>{project.title}</h2>
                        <p className={styles.cardDescription}>
                            {project.nodeCount} 个节点 · {project.connectionCount} 条连线
                        </p>
                    </button>
                )}
            </div>
            <div className={styles.cardFooter}>
                <p className={styles.updatedAt}>更新于 {new Date(project.updatedAt).toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })}</p>
                <div className={styles.cardActions} onClick={(event) => event.stopPropagation()}>
                    {editing ? (
                        <>
                            <OceanUtilityControl size="sm" icon={<Check />} onClick={saveTitle} aria-label="保存名称" />
                            <OceanUtilityControl size="sm" icon={<X />} onClick={stopEditing} aria-label="取消重命名" />
                        </>
                    ) : (
                        <>
                            <OceanUtilityControl size="sm" icon={exporting ? <LoaderCircle className="animate-spin" /> : <Download />} disabled={exporting} onClick={() => void exportProject()} aria-label="导出" title="导出" />
                            <OceanUtilityControl size="sm" icon={<Share2 />} onClick={() => router.push(`/works?sourceType=canvas&sourceId=${encodeURIComponent(project.id)}`)} aria-label="发布作品" title="发布作品" />
                            <OceanUtilityControl size="sm" icon={<Pencil />} onClick={() => startEditing(project.id, project.title)} aria-label="重命名" title="重命名" />
                            <OceanUtilityControl size="sm" icon={<Trash2 />} className={styles.dangerControl} onClick={() => setDeleteIds([project.id])} aria-label="删除" title="删除" />
                        </>
                    )}
                </div>
            </div>
        </OceanGlassCard>
    );
}
