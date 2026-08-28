"use client";

import { Compass, Images } from "lucide-react";
import { useState } from "react";

import { OceanContentCard, OceanGlassCard, OceanReveal, OceanStatusCluster } from "@/components/ocean";
import { PublicCreatorProfile } from "@/components/works/public-creator-profile";
import { PublicWorkPreviewModal } from "@/components/works/public-work-preview-modal";
import type { PublicCreatorPage } from "@/services/api/work-community";

import styles from "./creator-page.module.css";

export function PublicCreatorView({ initialData }: { initialData: PublicCreatorPage }) {
    const [previewSlug, setPreviewSlug] = useState("");
    const profilePath = `/u/${encodeURIComponent(initialData.profile.username)}`;
    const displayName = initialData.profile.displayName || initialData.profile.username;

    return (
        <div className={styles.container} data-ocean-creator-view>
            <OceanReveal>
                <header className={styles.intro} aria-label="创作者主页概览">
                    <div className={styles.introCopy}>
                        <div className={styles.eyebrow}>
                            <span className={styles.eyebrowIcon}>
                                <Compass className="size-4" aria-hidden="true" />
                            </span>
                            公开创作者主页
                        </div>
                        <p className={styles.description}>查看创作者公开资料与已发布作品，关注值得继续探索的创作方向。</p>
                    </div>
                    <OceanStatusCluster
                        className={styles.status}
                        label="创作者主页状态"
                        items={[
                            { id: "works", label: "公开作品", detail: `${initialData.profile.publishedWorkCount} 项`, tone: initialData.profile.publishedWorkCount ? "success" : "neutral" },
                            { id: "interaction", label: "互动方式", detail: initialData.profile.canFollow ? "可关注作者" : "仅浏览", tone: "neutral" },
                        ]}
                    />
                </header>
            </OceanReveal>

            <OceanReveal delay={60} className={styles.profileReveal}>
                <OceanGlassCard as="section" variant="panel" className={styles.profileSurface} aria-label={`${displayName} 的公开资料与作品`} data-ocean-surface="creator-profile">
                    <PublicCreatorProfile initialData={initialData} nextPath={profilePath} onOpenWork={setPreviewSlug} />
                </OceanGlassCard>
            </OceanReveal>

            {!initialData.items.length ? (
                <OceanReveal delay={120}>
                    <OceanContentCard
                        className={styles.emptyCard}
                        title="还没有公开作品"
                        description="该创作者暂未发布可供浏览的图片或视频作品。"
                        meta="作品发布后会显示在这里。"
                        media={
                            <span className={styles.emptyCardIcon} aria-hidden="true">
                                <Images className="size-4" />
                            </span>
                        }
                        interactive={false}
                        aria-label="还没有公开作品"
                    />
                </OceanReveal>
            ) : null}

            <PublicWorkPreviewModal slug={previewSlug || undefined} onClose={() => setPreviewSlug("")} />
        </div>
    );
}
