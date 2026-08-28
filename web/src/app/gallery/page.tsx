import type { Metadata } from "next";
import Link from "next/link";
import { Compass, Home, Sparkles } from "lucide-react";

import { OceanGlassCard, OceanReveal, OceanStatusCluster, OceanUtilityControl } from "@/components/ocean";
import { SiteLogo } from "@/components/layout/site-logo";
import { getPublicSiteSettings } from "@/lib/server/site-metadata";
import { loadGallery, parseGalleryFilters } from "./gallery-data";
import { GalleryPublishLink } from "./gallery-publish-link";
import { GalleryThemeToggle } from "./gallery-theme-toggle";
import { GalleryView } from "./gallery-view";

import styles from "./gallery-page.module.css";

type GallerySearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata(): Promise<Metadata> {
    const site = await getPublicSiteSettings();
    return {
        title: `作品广场 | ${site.title}`,
        description: "浏览社区公开发布并通过审核的图片、视频、画布与短剧作品。",
        alternates: { canonical: "/gallery" },
        robots: { index: true, follow: true },
    };
}

export default async function GalleryPage({ searchParams }: { searchParams: GallerySearchParams }) {
    const sitePromise = getPublicSiteSettings();
    const filters = parseGalleryFilters(await searchParams);
    const [site, gallery] = await Promise.all([sitePromise, loadGallery(filters)]);
    const statusTone = gallery.error ? "danger" : gallery.items.length ? "success" : "neutral";
    const statusDetail = gallery.error ? "暂时不可用" : gallery.items.length ? `${gallery.items.length} 项在本页` : "等待公开作品";
    const hasActiveFilters = Boolean(filters.keyword || filters.category || filters.tag || filters.featured || filters.sort !== "random");

    return (
        <main className={`${styles.page} app-scroll-page`} data-ocean-page="gallery">
            <header className={styles.topbar}>
                <div className={styles.topbarInner}>
                    <Link href="/" className={styles.brand} aria-label={site.title}>
                        <SiteLogo logoUrl={site.logoUrl || "/logo.svg"} className="size-7 sm:size-8" />
                        <span className={styles.brandName}>{site.title}</span>
                    </Link>
                    <div className={styles.headerActions}>
                        <Link href="/" className={styles.homeLink}>
                            <Home className="size-4" aria-hidden="true" />
                            <span>返回首页</span>
                        </Link>
                        <GalleryPublishLink className={styles.publishLink} />
                        <GalleryThemeToggle />
                    </div>
                </div>
            </header>

            <div className={styles.container}>
                <OceanReveal>
                    <section className={styles.intro} aria-label="作品广场概览">
                        <div className={styles.introCopy}>
                            <div className={styles.eyebrow}>
                                <span className={styles.eyebrowIcon}>
                                    <Compass className="size-4" aria-hidden="true" />
                                </span>
                                公开创作社区
                            </div>
                            <p className={styles.description}>探索图片、视频、画布与短剧作品，找到值得继续发展的创作方向。</p>
                        </div>
                        <OceanStatusCluster
                            className={styles.status}
                            label="作品广场状态"
                            items={[
                                { id: "gallery", label: "公开作品", detail: statusDetail, tone: statusTone },
                                { id: "pagination", label: "浏览方式", detail: gallery.nextCursor ? "可继续加载" : "当前页结尾", tone: "neutral" },
                            ]}
                        />
                    </section>
                </OceanReveal>

                <OceanReveal delay={60} className={styles.galleryReveal}>
                    <OceanGlassCard as="section" variant="panel" className={styles.gallerySurface} aria-label="作品广场">
                        <div className={styles.galleryViewport}>
                            <GalleryView filters={filters} gallery={gallery} basePath="/gallery" />
                            {hasActiveFilters ? (
                                <form action="/gallery" className={styles.resetForm}>
                                    <OceanUtilityControl type="submit" size="sm" icon={<Sparkles className="size-3.5" aria-hidden="true" />} label="重新浏览全部作品" />
                                </form>
                            ) : null}
                        </div>
                    </OceanGlassCard>
                </OceanReveal>
            </div>
        </main>
    );
}
