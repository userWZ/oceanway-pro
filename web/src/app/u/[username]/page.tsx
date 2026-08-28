import type { Metadata } from "next";
import { ArrowLeft, Compass, DatabaseZap } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import { GalleryThemeToggle } from "@/app/gallery/gallery-theme-toggle";
import { OceanGlassCard, OceanReveal } from "@/components/ocean";
import { SiteLogo } from "@/components/layout/site-logo";
import { getCurrentUser } from "@/lib/auth/session";
import { absoluteSiteUrl, getPublicSiteSettings, siteMetadataBase } from "@/lib/server/site-metadata";
import { getPublicCreatorPage, getPublicCreatorProfile, WorkCommunityServiceError } from "@/lib/server/work-community-service";
import type { PublicCreatorPage } from "@/services/api/work-community";
import { PublicCreatorView } from "./public-creator-view";

import styles from "./creator-page.module.css";

type CreatorPageProps = { params: Promise<{ username: string }> };

const loadCreatorProfile = cache(async (username: string) => {
    try {
        return await getPublicCreatorProfile(username);
    } catch (error) {
        if (error instanceof WorkCommunityServiceError && error.status === 404) return null;
        if (isCommunityUnavailable(error)) return undefined;
        throw error;
    }
});

const loadCreatorPage = cache(async (username: string, viewerUserId: string) => {
    try {
        return (await getPublicCreatorPage(username, viewerUserId || undefined, { limit: 18 })) as PublicCreatorPage;
    } catch (error) {
        if (error instanceof WorkCommunityServiceError && error.status === 404) return null;
        if (isCommunityUnavailable(error)) return undefined;
        throw error;
    }
});

export async function generateMetadata({ params }: CreatorPageProps): Promise<Metadata> {
    const { username } = await params;
    const [profile, site] = await Promise.all([loadCreatorProfile(username), getPublicSiteSettings()]);
    if (profile === undefined) return { title: `创作者主页暂不可用 | ${site.title}`, robots: { index: false, follow: false } };
    if (!profile) return { title: `创作者不存在 | ${site.title}`, robots: { index: false, follow: false } };
    const canonical = `/u/${encodeURIComponent(profile.username)}`;
    const title = `${profile.displayName || profile.username} (@${profile.username}) | ${site.title}`;
    const description = profile.bio || `查看 ${profile.displayName || profile.username} 发布的图片与视频作品。`;
    const image = absoluteSiteUrl(profile.avatarUrl || site.logoUrl || "/logo.svg", siteMetadataBase());
    return {
        metadataBase: siteMetadataBase(),
        title,
        description,
        alternates: { canonical },
        robots: { index: true, follow: true },
        openGraph: { type: "profile", title, description, siteName: site.title, url: canonical, images: [{ url: image, alt: profile.displayName || profile.username }], locale: "zh_CN" },
        twitter: { card: "summary", title, description, images: [image] },
    };
}

export default async function CreatorPage({ params }: CreatorPageProps) {
    const { username } = await params;
    const sitePromise = getPublicSiteSettings();
    const viewer = await getCurrentUser();
    const [site, data] = await Promise.all([sitePromise, loadCreatorPage(username, viewer?.id || "")]);
    if (data === null) notFound();

    return (
        <main className={`${styles.page} app-scroll-page`} data-ocean-page="creator">
            <header className={styles.topbar}>
                <div className={styles.topbarInner}>
                    <Link href="/" className={styles.brand} aria-label={site.title}>
                        <SiteLogo logoUrl={site.logoUrl || "/logo.svg"} className="size-7 sm:size-8" />
                        <span className={styles.brandName}>{site.title}</span>
                    </Link>
                    <div className={styles.headerActions}>
                        <Link href="/" className={styles.headerLink} aria-label="返回首页">
                            <ArrowLeft className="size-3.5" aria-hidden="true" />
                            <span>首页</span>
                        </Link>
                        <Link href="/gallery" className={styles.headerLink} aria-label="打开作品广场">
                            <Compass className="size-3.5" aria-hidden="true" />
                            <span>作品广场</span>
                        </Link>
                        <GalleryThemeToggle />
                    </div>
                </div>
            </header>
            {data ? (
                <PublicCreatorView initialData={data} />
            ) : (
                <div className={styles.container}>
                    <OceanReveal disabled>
                        <OceanGlassCard as="section" variant="panel" className={styles.unavailable} aria-labelledby="creator-unavailable-title">
                            <div className={styles.unavailableHeading}>
                                <span className={styles.unavailableIcon} aria-hidden="true">
                                    <DatabaseZap className="size-5" />
                                </span>
                                <div className={styles.headingCopy}>
                                    <p className={styles.eyebrow}>公开创作者</p>
                                    <h1 id="creator-unavailable-title" className={styles.title}>
                                        创作者主页暂不可用
                                    </h1>
                                </div>
                            </div>
                            <div className={styles.unavailableMessage}>
                                <span className={styles.unavailableCardIcon} aria-hidden="true">
                                    <DatabaseZap className="size-4" />
                                </span>
                                <div className={styles.unavailableCopy}>
                                    <p className={styles.unavailableLabel}>公开资料服务暂不可用</p>
                                    <p className={styles.unavailableDescription}>当前部署未启用 PostgreSQL，作品发布与社区数据暂时无法读取。</p>
                                    <p className={styles.unavailableMeta}>请稍后重试，或先返回首页继续创作。</p>
                                </div>
                                <Link href="/" className={styles.returnLink}>
                                    返回首页
                                </Link>
                            </div>
                        </OceanGlassCard>
                    </OceanReveal>
                </div>
            )}
        </main>
    );
}

function isCommunityUnavailable(error: unknown) {
    return error instanceof WorkCommunityServiceError && error.status === 409 && error.message.includes("需要启用 PostgreSQL");
}
