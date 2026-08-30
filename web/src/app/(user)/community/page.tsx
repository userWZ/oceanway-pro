import type { Metadata } from "next";

import { Compass } from "lucide-react";

import { OceanGlassCard, OceanReveal, OceanStatusCluster } from "@/components/ocean";
import { loadGallery, parseGalleryFilters } from "@/app/gallery/gallery-data";
import { GalleryView } from "@/app/gallery/gallery-view";

import styles from "./community-page.module.css";

type CommunitySearchParams = Promise<Record<string, string | string[] | undefined>>;

export const metadata: Metadata = {
    title: "作品广场",
    robots: { index: false, follow: false },
};

export default async function CommunityPage({ searchParams }: { searchParams: CommunitySearchParams }) {
    const filters = parseGalleryFilters(await searchParams);
    const gallery = await loadGallery(filters);
    const statusTone = gallery.error ? "danger" : gallery.items.length ? "success" : "neutral";
    const statusDetail = gallery.error ? "暂时不可用" : gallery.items.length ? `${gallery.items.length} 项已加载` : "等待公开作品";
    return (
        <main className={`${styles.page} h-full min-h-0 overflow-y-auto`} data-ocean-page="community">
            <div className={styles.container}>
                <OceanReveal>
                    <header className={styles.header}>
                        <div className={styles.headingCopy}>
                            <div className={styles.eyebrow}>
                                <span className={styles.eyebrowIcon}>
                                    <Compass className="size-4" aria-hidden="true" />
                                </span>
                                社区空间
                            </div>
                            <h1 className={styles.title}>发现创作灵感</h1>
                            <p className={styles.description}>浏览公开发布并通过审核的作品，找到可以继续探索的视觉方向。</p>
                        </div>
                        <OceanStatusCluster
                            className={styles.status}
                            label="社区作品状态"
                            items={[
                                { id: "gallery", label: "公开作品", detail: statusDetail, tone: statusTone },
                                { id: "pagination", label: "浏览方式", detail: gallery.nextCursor ? "可继续加载" : "当前页结尾", tone: "neutral" },
                            ]}
                        />
                    </header>
                </OceanReveal>

                <OceanReveal delay={60} className={styles.galleryReveal}>
                    <OceanGlassCard as="section" variant="panel" className={styles.gallerySurface} aria-label="社区作品浏览">
                        <div className={styles.galleryViewport}>
                            <GalleryView filters={filters} gallery={gallery} basePath="/community" embedded />
                        </div>
                    </OceanGlassCard>
                </OceanReveal>
            </div>
        </main>
    );
}
