"use client";

import { App, Popconfirm, Tooltip } from "antd";
import { ArrowUpRight, Clapperboard, Share2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { OceanGlassCard, OceanUtilityControl } from "@/components/ocean";

import type { DramaProjectSummary } from "../types";
import { useDramaStore } from "../stores/use-drama-store";
import styles from "../drama-list.module.css";

export function DramaProjectCard({ project }: { project: DramaProjectSummary }) {
    const router = useRouter();
    const { message } = App.useApp();
    const deleteProject = useDramaStore((state) => state.deleteProject);
    const pendingCount = project.pendingTaskCount;
    const failedCount = project.failedTaskCount;
    const projectStatus = project.status === "archived" ? "已归档" : "进行中";
    return (
        <OceanGlassCard as="section" variant="card" interactive role="article" aria-label={`短剧项目 ${project.title}`} className={styles.projectCard}>
            <Link href={`/drama/${project.id}`} className={styles.projectLink} aria-label={`进入短剧项目：${project.title}`}>
                <span className="sr-only">进入短剧项目：{project.title}</span>
            </Link>
            <div className={styles.projectBody}>
                <span className={styles.projectIcon}>
                    <Clapperboard className="size-4" aria-hidden="true" />
                </span>
                <div className={styles.projectCopy}>
                    <h2 className={styles.projectTitle}>{project.title}</h2>
                    <p className={styles.projectSummary}>{project.summary || "还没有填写项目简介"}</p>
                </div>
                <ArrowUpRight className={styles.projectArrow} size={15} aria-hidden="true" />
            </div>
            <div className={styles.projectBadges}>
                <span className={`${styles.statusBadge} ${project.status === "archived" ? styles.statusBadgeNeutral : styles.statusBadgeActive}`}>{projectStatus}</span>
                {pendingCount ? <span className={`${styles.statusBadge} ${styles.statusBadgePending}`}>{pendingCount} 执行中</span> : null}
                {failedCount ? <span className={`${styles.statusBadge} ${styles.statusBadgeFailed}`}>{failedCount} 失败</span> : null}
                <span className={`${styles.statusBadge} ${styles.statusBadgeNeutral}`}>{project.ratio}</span>
            </div>
            <div className={styles.projectFooter}>
                <div className={styles.projectMeta}>
                    {project.episodeCount} 集 · {project.characterCount} 角色 · {project.sceneCount} 场景 · {project.shotCount} 分镜
                </div>
                <div className={styles.projectActions} onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
                    <Popconfirm title="删除这个短剧项目？" onConfirm={() => deleteProject(project.id).catch((error) => message.error(error instanceof Error ? error.message : "项目删除失败"))}>
                        <Tooltip title="删除项目">
                            <OceanUtilityControl size="sm" icon={<Trash2 />} className={styles.dangerControl} aria-label="删除项目" title="删除项目" />
                        </Tooltip>
                    </Popconfirm>
                    <OceanUtilityControl size="sm" icon={<Share2 />} label="发布" onClick={() => router.push(`/works?sourceType=drama&sourceId=${encodeURIComponent(project.id)}`)} />
                </div>
            </div>
        </OceanGlassCard>
    );
}
