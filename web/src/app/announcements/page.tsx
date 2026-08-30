import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Megaphone } from "lucide-react";

import { OceanGlassCard, OceanReveal, OceanStatusCluster } from "@/components/ocean";
import { listAnnouncementsPage } from "@/lib/auth/store";

import styles from "../public-info-page.module.css";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 20;
export const metadata: Metadata = {
    title: "网站公告",
    description: "查看站点通知、维护说明和功能更新。",
    alternates: { canonical: "/announcements" },
    robots: { index: true, follow: true },
};

export default async function AnnouncementsPage({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
    const params = searchParams ? await searchParams : {};
    const page = positiveInteger(first(params.page), 1);
    const announcementPage = await listAnnouncementsPage(false, { page, pageSize: PAGE_SIZE });
    const totalPages = Math.max(1, Math.ceil(announcementPage.total / announcementPage.pageSize));

    return (
        <main className={`${styles.page} app-scroll-page`} data-ocean-page="announcements">
            <div className={styles.container}>
                <Link href="/" className={styles.backLink}>
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    返回首页
                </Link>

                <OceanReveal className={styles.reveal} disabled>
                    <OceanGlassCard as="section" variant="hero" className={`${styles.surface} ${styles.hero}`} aria-labelledby="announcements-title">
                        <div className={styles.heroHeader}>
                            <div className={styles.heroCopy}>
                                <div className={styles.eyebrow}>
                                    <span className={styles.eyebrowIcon} aria-hidden="true">
                                        <Megaphone className="size-4" />
                                    </span>
                                    <span>站点动态</span>
                                </div>
                                <h1 id="announcements-title" className={styles.title}>
                                    网站公告
                                </h1>
                                <p className={styles.description}>按发布时间展示站点通知、维护说明和功能提醒。</p>
                            </div>
                            <OceanStatusCluster className={styles.status} label="公告状态" items={[{ id: "feed", label: "公告源", detail: announcementPage.items.length ? `${announcementPage.total} 条记录` : "暂无新公告", tone: "neutral" }]} />
                        </div>
                    </OceanGlassCard>
                </OceanReveal>

                <div className={styles.announcementList}>
                    {announcementPage.items.map((announcement, index) => (
                        <OceanReveal key={announcement.id} className={styles.reveal} delay={Math.min(index * 24, 160)} disabled>
                            <OceanGlassCard as="section" role="article" variant="card" className={styles.announcement} id={announcement.id}>
                                <div className={styles.announcementHeader}>
                                    <h2 className={styles.announcementTitle}>{announcement.title}</h2>
                                    <time className={styles.announcementTime}>{new Date(announcement.createdAt).toLocaleString("zh-CN")}</time>
                                </div>
                                <p className={styles.announcementBody}>{announcement.content}</p>
                            </OceanGlassCard>
                        </OceanReveal>
                    ))}
                    {!announcementPage.items.length ? <div className={styles.empty}>暂无公告</div> : null}
                </div>

                {announcementPage.total > announcementPage.pageSize ? (
                    <nav className={styles.pagination} aria-label="公告分页">
                        {page > 1 ? (
                            <Link href={announcementPageHref(page - 1)} className={styles.pageLink}>
                                <ChevronLeft className="size-4" aria-hidden="true" />
                                上一页
                            </Link>
                        ) : null}
                        <span className={styles.pageCount}>
                            第 {page} / {totalPages} 页
                        </span>
                        {page < totalPages ? (
                            <Link href={announcementPageHref(page + 1)} className={styles.pageLink}>
                                下一页
                                <ChevronRight className="size-4" aria-hidden="true" />
                            </Link>
                        ) : null}
                    </nav>
                ) : null}
            </div>
        </main>
    );
}

function first(value: string | string[] | undefined) {
    return Array.isArray(value) ? value[0] : value;
}

function positiveInteger(value: string | undefined, fallback: number) {
    const number = Number(value);
    return Number.isSafeInteger(number) && number > 0 ? number : fallback;
}

function announcementPageHref(page: number) {
    return page <= 1 ? "/announcements" : `/announcements?page=${page}`;
}
