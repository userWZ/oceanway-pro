import type { Metadata } from "next";
import { ArrowUpRight, CalendarDays, DatabaseZap, Eye, Sparkles } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import { OceanGlassCard, OceanReveal, OceanStatusCluster } from "@/components/ocean";
import { SiteLogo } from "@/components/layout/site-logo";
import { PublicWorkCommunityActions } from "@/components/works/public-work-community-actions";
import { PublicWorkMediaBrowser } from "@/components/works/public-work-media-browser";
import { createAgentPromptHref } from "@/lib/create-agent-prompt";
import { GalleryThemeToggle } from "@/app/gallery/gallery-theme-toggle";
import { WorkPublicationServiceError, getPublicWorkPublication } from "@/lib/server/work-publication-service";
import { imagePreviewUrl } from "@/lib/media-image-url";
import { absoluteSiteUrl, getPublicSiteSettings, siteMetadataBase } from "@/lib/server/site-metadata";
import { buildCreativeWorkStructuredData, serializeStructuredData } from "@/lib/structured-data";
import { userAvatarFallback } from "@/lib/user-avatar";
import type { SiteSettings } from "@/lib/auth/store";
import { WorkViewTracker } from "./work-view-tracker";
import { WorkGovernanceActions } from "./work-governance-actions";
import { WorkPromptActions } from "./work-prompt-actions";

import styles from "./share-page.module.css";

type SharePageProps = { params: Promise<{ slug: string }> };

const getSharedWork = cache(async (slug: string) => {
    try {
        return await getPublicWorkPublication(slug);
    } catch (error) {
        if (error instanceof WorkPublicationServiceError && error.status === 404) return null;
        if (isPublicationUnavailable(error)) return undefined;
        throw error;
    }
});

export async function generateMetadata({ params }: SharePageProps): Promise<Metadata> {
    const { slug } = await params;
    const [work, site] = await Promise.all([getSharedWork(slug), getPublicSiteSettings()]);
    if (work === undefined) return { title: `作品分享暂不可用 | ${site.title}`, robots: { index: false, follow: false } };
    if (!work) return { title: `作品不存在 | ${site.title}`, robots: { index: false, follow: false } };

    const base = siteMetadataBase();
    const canonical = `/share/${encodeURIComponent(work.slug)}`;
    const cover = work.assets.find((asset) => asset.role === "cover" && asset.mediaType === "image") || work.assets.find((asset) => asset.mediaType === "image");
    const imageUrl = absoluteSiteUrl(cover ? imagePreviewUrl(cover.url, 1920) : site.logoUrl || "/logo.svg", base);
    const description = work.description || `${work.authorName ? `${work.authorName} 的` : ""}${work.category}作品`;
    const title = `${work.title} | ${site.title}`;
    return {
        metadataBase: base,
        title,
        description,
        keywords: work.tags,
        alternates: { canonical },
        robots: work.visibility === "public" ? { index: true, follow: true } : { index: false, follow: true, noarchive: true },
        openGraph: {
            type: "article",
            title,
            description,
            siteName: site.title,
            url: canonical,
            images: [{ url: imageUrl, alt: work.title }],
            publishedTime: work.publishedAt,
            locale: "zh_CN",
        },
        twitter: {
            card: cover ? "summary_large_image" : "summary",
            title,
            description,
            images: [imageUrl],
        },
    };
}

export default async function SharePage({ params }: SharePageProps) {
    const { slug } = await params;
    const [work, site] = await Promise.all([getSharedWork(slug), getPublicSiteSettings()]);
    if (work === null) notFound();
    if (work === undefined) {
        return (
            <main className={`${styles.page} app-scroll-page`} data-ocean-page="share" data-ocean-share-state="unavailable">
                <ShareHeader site={site} />
                <OceanReveal disabled className={styles.stateWrap}>
                    <OceanGlassCard as="section" variant="panel" className={styles.stateCard} aria-labelledby="share-unavailable-title">
                        <span className={styles.stateIcon} aria-hidden="true">
                            <DatabaseZap className="size-5" />
                        </span>
                        <h1 id="share-unavailable-title" className={styles.stateTitle}>
                            作品分享暂不可用
                        </h1>
                        <p className={styles.stateCopy}>当前部署未启用 PostgreSQL，公开作品与分享数据暂时无法读取。</p>
                        <Link href="/" className={styles.primaryLink}>
                            返回首页
                        </Link>
                    </OceanGlassCard>
                </OceanReveal>
            </main>
        );
    }
    const contentAssets = work.assets.filter((asset) => asset.role === "content").sort((left, right) => left.sortOrder - right.sortOrder);
    const createHref = createAgentPromptHref(work.publicPrompt);
    const base = siteMetadataBase();
    const canonicalUrl = absoluteSiteUrl(`/share/${encodeURIComponent(work.slug)}`, base);
    const cover = work.assets.find((asset) => asset.role === "cover" && asset.mediaType === "image") || work.assets.find((asset) => asset.mediaType === "image");
    const structuredData = buildCreativeWorkStructuredData({
        visibility: work.visibility,
        url: canonicalUrl,
        websiteId: `${absoluteSiteUrl("/", base)}#website`,
        title: work.title,
        description: work.description || `${work.authorName ? `${work.authorName} 的` : ""}${work.category}作品`,
        publishedAt: work.publishedAt,
        category: work.category,
        tags: work.tags,
        authorName: work.authorName,
        imageUrl: cover ? absoluteSiteUrl(imagePreviewUrl(cover.url, 1920), base) : undefined,
    });
    const authorIdentity = (
        <>
            <span className={styles.authorAvatar}>{work.authorAvatarUrl ? <img src={work.authorAvatarUrl} alt="" /> : userAvatarFallback(work.authorName || "匿名作者")}</span>
            <div className={styles.authorCopy}>
                <span className={styles.authorLabel}>作者</span>
                <span className={styles.authorName}>{work.authorName || "匿名作者"}</span>
            </div>
        </>
    );

    return (
        <main className={`${styles.page} app-scroll-page`} data-ocean-page="share" data-ocean-share-state="ready">
            {structuredData ? <script id="creative-work-json-ld" type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(structuredData) }} /> : null}
            <WorkViewTracker slug={work.slug} />
            <ShareHeader site={site} />

            <div className={styles.container}>
                <OceanReveal>
                    <OceanGlassCard as="section" variant="hero" className={styles.heroSurface} aria-labelledby="share-title">
                        <div className={styles.heroLayout}>
                            <div className={styles.heroCopy}>
                                <div className={styles.heroMeta}>
                                    <span>{sourceTypeLabel(work.sourceType)}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{work.category}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{work.visibility === "public" ? "公开作品" : "仅链接分享"}</span>
                                </div>
                                <h1 id="share-title" className={styles.heroTitle}>
                                    {work.title}
                                </h1>
                            </div>
                            <div className={styles.heroActions}>
                                <WorkGovernanceActions slug={work.slug} createHref={work.publicPrompt ? createHref : undefined} />
                            </div>
                        </div>
                    </OceanGlassCard>
                </OceanReveal>

                <div className={styles.contentGrid}>
                    <OceanReveal className={styles.mediaReveal} delay={60}>
                        <OceanGlassCard as="section" variant="panel" className={styles.mediaSurface} aria-label="作品预览">
                            <PublicWorkMediaBrowser assets={contentAssets} title={work.title} />
                        </OceanGlassCard>
                    </OceanReveal>

                    <OceanReveal className={styles.infoReveal} delay={100}>
                        <OceanGlassCard as="aside" variant="panel" className={styles.infoSurface} aria-label="作品信息">
                            <div className={styles.infoScroll}>
                                <div className={styles.authorRow}>
                                    {work.authorUsername ? (
                                        <Link href={`/u/${encodeURIComponent(work.authorUsername)}`} className={styles.authorLink}>
                                            {authorIdentity}
                                        </Link>
                                    ) : (
                                        <div className={styles.authorLink}>{authorIdentity}</div>
                                    )}
                                </div>

                                <OceanStatusCluster
                                    className={styles.statusCluster}
                                    label="作品摘要"
                                    items={[
                                        { id: "published", label: formatPublishedDate(work.publishedAt), detail: "发布时间", tone: "neutral", icon: <CalendarDays /> },
                                        { id: "views", label: `${work.viewCount}`, detail: "次访问", tone: "neutral", icon: <Eye /> },
                                    ]}
                                />

                                <div className={styles.communityRow}>
                                    <PublicWorkCommunityActions slug={work.slug} />
                                </div>

                                {work.description ? (
                                    <section className={styles.infoSection}>
                                        <h2>作品说明</h2>
                                        <p>{work.description}</p>
                                    </section>
                                ) : null}

                                <section className={styles.infoSection}>
                                    <div className={styles.sectionHeading}>
                                        <h2>公开提示词</h2>
                                        <Sparkles className="size-4" aria-hidden="true" />
                                    </div>
                                    {work.publicPrompt ? (
                                        <>
                                            <pre>{work.publicPrompt}</pre>
                                            <WorkPromptActions prompt={work.publicPrompt} createHref={createHref} />
                                        </>
                                    ) : (
                                        <p>作者没有公开提示词。</p>
                                    )}
                                </section>

                                {work.tags.length ? (
                                    <div className={styles.tags} aria-label="作品标签">
                                        {work.tags.map((tag) => (
                                            <span key={tag}>#{tag}</span>
                                        ))}
                                    </div>
                                ) : null}
                            </div>
                        </OceanGlassCard>
                    </OceanReveal>
                </div>

                <footer className={styles.footer}>
                    <div className={styles.footerBrand}>
                        <SiteLogo logoUrl={site.logoUrl || "/logo.svg"} className="size-9" />
                        <div className={styles.footerCopy}>
                            <div>{site.title}</div>
                            <span>创作、发布与分享你的作品</span>
                        </div>
                    </div>
                    <Link href="/create" className={styles.footerLink}>
                        创建我的作品
                        <ArrowUpRight className="size-4" />
                    </Link>
                </footer>
            </div>
        </main>
    );
}

function sourceTypeLabel(sourceType: "media" | "canvas" | "drama") {
    return sourceType === "media" ? "素材作品" : sourceType === "canvas" ? "画布作品" : "短剧作品";
}

function formatPublishedDate(value: string) {
    return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "long", day: "numeric" }).format(new Date(value));
}

function ShareHeader({ site }: { site: SiteSettings }) {
    return (
        <header className={styles.topbar}>
            <div className={styles.topbarInner}>
                <Link href="/" className={styles.brand} aria-label={site.title}>
                    <SiteLogo logoUrl={site.logoUrl || "/logo.svg"} className="size-7 sm:size-8" />
                    <span className={styles.brandName}>{site.title}</span>
                </Link>
                <GalleryThemeToggle />
            </div>
        </header>
    );
}

function isPublicationUnavailable(error: unknown) {
    return error instanceof WorkPublicationServiceError && error.status === 409 && error.message.includes("需要启用 PostgreSQL");
}
