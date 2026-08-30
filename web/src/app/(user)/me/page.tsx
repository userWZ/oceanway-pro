"use client";

import { App, Button, Input, Pagination } from "antd";
import { ExternalLink, Grid3X3, Heart, ImageIcon, Share2, UserPlus, UserRoundPen, Users } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { SiteLogo } from "@/components/layout/site-logo";
import { OceanContentCard, OceanDialog, OceanGlassCard, OceanLoadingShell, OceanReveal, OceanStatusCluster, OceanUtilityControl } from "@/components/ocean";
import { ProfileAvatarUploader } from "@/components/profile/profile-avatar-uploader";
import { PublicWorkGalleryCard } from "@/components/works/public-work-gallery-card";
import { ResponsiveMasonryGrid } from "@/components/works/responsive-masonry-grid";
import { PublicWorkPreviewModal } from "@/components/works/public-work-preview-modal";
import { PublicCreatorModal } from "@/components/works/public-creator-modal";
import { useCopyText } from "@/hooks/use-copy-text";
import { userAvatarFallback } from "@/lib/user-avatar";
import { getPublicCreatorPage, listCommunityActivity, type CommunityActivityPage, type CommunityActivitySummary, type PublicCreatorPage } from "@/services/api/work-community";
import { type LocalUser, useUserStore } from "@/stores/use-user-store";
import { CommunityActivityModal, type CommunityActivityView } from "./community-activity-modal";
import styles from "./me-profile-page.module.css";

const PAGE_SIZE = 18;
type ProfileTab = "published" | "likes";
type LikedWorksPage = Extract<CommunityActivityPage, { view: "likes" }>;

export default function MyCreatorPage() {
    const { message } = App.useApp();
    const copyText = useCopyText();
    const user = useUserStore((state) => state.user);
    const setUser = useUserStore((state) => state.setUser);
    const [activeTab, setActiveTab] = useState<ProfileTab>("published");
    const [summary, setSummary] = useState<CommunityActivitySummary>();
    const [publishedPage, setPublishedPage] = useState<PublicCreatorPage>();
    const [publishedLoading, setPublishedLoading] = useState(true);
    const [publishedMoreLoading, setPublishedMoreLoading] = useState(false);
    const [likedPage, setLikedPage] = useState<LikedWorksPage>();
    const [likedPageNumber, setLikedPageNumber] = useState(1);
    const [likedLoading, setLikedLoading] = useState(false);
    const [previewSlug, setPreviewSlug] = useState("");
    const [creatorUsername, setCreatorUsername] = useState("");
    const [activityView, setActivityView] = useState<CommunityActivityView>();
    const [editOpen, setEditOpen] = useState(false);
    const [draftDisplayName, setDraftDisplayName] = useState("");
    const [draftBio, setDraftBio] = useState("");
    const [savingProfile, setSavingProfile] = useState(false);

    useEffect(() => {
        if (!user) return;
        setDraftDisplayName(user.displayName || user.username);
        setDraftBio(user.bio || "");
    }, [user]);

    useEffect(() => {
        if (!user?.username) return;
        let active = true;
        setPublishedLoading(true);
        void Promise.allSettled([listCommunityActivity({ view: "summary" }), getPublicCreatorPage(user.username, { limit: PAGE_SIZE })])
            .then(([summaryResult, publishedResult]) => {
                if (!active) return;
                if (summaryResult.status === "fulfilled" && summaryResult.value.view === "summary") setSummary(summaryResult.value);
                else message.error(summaryResult.status === "rejected" && summaryResult.reason instanceof Error ? summaryResult.reason.message : "主页摘要加载失败");

                if (publishedResult.status === "fulfilled") setPublishedPage(publishedResult.value);
                else setPublishedPage(undefined);
            })
            .finally(() => {
                if (active) setPublishedLoading(false);
            });
        return () => {
            active = false;
        };
    }, [message, user?.username]);

    useEffect(() => {
        if (activeTab !== "likes") return;
        let active = true;
        setLikedLoading(true);
        void listCommunityActivity({ view: "likes", page: likedPageNumber, pageSize: PAGE_SIZE })
            .then((result) => {
                if (active && result.view === "likes") setLikedPage(result);
            })
            .catch((error) => {
                if (active) message.error(error instanceof Error ? error.message : "喜欢的作品加载失败");
            })
            .finally(() => {
                if (active) setLikedLoading(false);
            });
        return () => {
            active = false;
        };
    }, [activeTab, likedPageNumber, message]);

    const loadMorePublished = useCallback(async () => {
        const cursor = publishedPage?.nextCursor;
        if (!user?.username || !cursor || publishedMoreLoading) return;
        setPublishedMoreLoading(true);
        try {
            const nextPage = await getPublicCreatorPage(user.username, { limit: PAGE_SIZE, cursor });
            setPublishedPage((current) => {
                if (!current) return nextPage;
                const known = new Set(current.items.map((item) => item.slug));
                return { profile: nextPage.profile, items: [...current.items, ...nextPage.items.filter((item) => !known.has(item.slug))], nextCursor: nextPage.nextCursor };
            });
        } catch (error) {
            message.error(error instanceof Error ? error.message : "更多作品加载失败");
        } finally {
            setPublishedMoreLoading(false);
        }
    }, [message, publishedMoreLoading, publishedPage?.nextCursor, user?.username]);

    const shareProfile = () => {
        if (!user?.username || !summary?.publicProfileAvailable) return;
        copyText(new URL(`/u/${encodeURIComponent(user.username)}`, window.location.origin).toString(), "主页链接已复制");
    };

    const syncVisibleProfile = useCallback((nextUser: LocalUser) => {
        setPublishedPage((current) => (current ? { ...current, profile: { ...current.profile, displayName: nextUser.displayName, bio: nextUser.bio, avatarUrl: nextUser.avatarUrl } } : current));
    }, []);

    const refreshCommunitySummary = useCallback(() => {
        void listCommunityActivity({ view: "summary" })
            .then((result) => {
                if (result.view === "summary") setSummary(result);
            })
            .catch((error) => message.error(error instanceof Error ? error.message : "主页摘要加载失败"));
    }, [message]);

    const saveProfile = async () => {
        if (!draftDisplayName.trim() || savingProfile) return;
        setSavingProfile(true);
        try {
            const response = await fetch("/api/auth/profile", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ displayName: draftDisplayName.trim(), bio: draftBio.trim() }),
            });
            const payload = (await response.json().catch(() => null)) as { user?: LocalUser; error?: string } | null;
            if (!response.ok || !payload?.user) throw new Error(payload?.error || "个人资料更新失败");
            setUser(payload.user);
            syncVisibleProfile(payload.user);
            setEditOpen(false);
            message.success("个人资料已更新");
        } catch (error) {
            message.error(error instanceof Error ? error.message : "个人资料更新失败");
        } finally {
            setSavingProfile(false);
        }
    };

    if (!user) {
        return (
            <main className={styles.page} data-ocean-page="me">
                <div className={styles.loadingState}>
                    <OceanLoadingShell label="正在同步个人主页" />
                </div>
            </main>
        );
    }

    const publicProfile = publishedPage?.profile;
    const profileDisplayName = publicProfile?.displayName || user.displayName || user.username;
    const bio = publicProfile?.bio || user.bio;
    const avatarUrl = publicProfile?.avatarUrl || user.avatarUrl;
    const metrics = {
        published: summary?.publishedWorkCount || 0,
        liked: summary?.likedWorkCount || 0,
        following: summary?.followingCount || 0,
        followers: summary?.followerCount || 0,
    };

    return (
        <main className={styles.page} data-ocean-page="me">
            <div className={styles.container}>
                <OceanReveal>
                    <OceanGlassCard as="section" variant="hero" className={styles.hero} aria-labelledby="my-profile-name">
                        <div className={styles.heroTop}>
                            <div className={styles.identityBlock}>
                                <span className={styles.avatar} aria-hidden="true">
                                    {avatarUrl ? <img src={avatarUrl} alt="" className={styles.avatarImage} /> : userAvatarFallback(profileDisplayName)}
                                </span>
                                <div className={styles.identityCopy}>
                                    <div className={styles.eyebrow}>
                                        <span className={styles.eyebrowIcon}>
                                            <ImageIcon className="size-4" aria-hidden="true" />
                                        </span>
                                        个人创作者
                                    </div>
                                    <div className={styles.nameRow}>
                                        <h1 id="my-profile-name" className={styles.title}>
                                            {profileDisplayName}
                                        </h1>
                                        <OceanUtilityControl className={styles.editControl} icon={<UserRoundPen className="size-4" />} aria-label="编辑个人资料" title="编辑个人资料" aria-haspopup="dialog" onClick={() => setEditOpen(true)} />
                                    </div>
                                    {bio ? <p className={styles.bio}>{bio}</p> : <p className={styles.bioEmpty}>还没有添加个人简介</p>}
                                </div>
                            </div>
                            <Button
                                className={styles.shareButton}
                                icon={<Share2 className="size-4" />}
                                disabled={!summary?.publicProfileAvailable}
                                onClick={shareProfile}
                                title={summary?.publicProfileAvailable ? "复制公开主页链接" : "使用资料身份发布作品后可分享主页"}
                            >
                                {summary?.publicProfileAvailable ? "分享主页" : "主页尚未公开"}
                            </Button>
                        </div>
                        <div className={styles.metrics} role="group" aria-label="主页统计">
                            <ProfileMetric label="作品" value={metrics.published} />
                            <ProfileMetric label="获赞" value={metrics.liked} onClick={() => setActivityView("likes")} />
                            <ProfileMetric label="关注" value={metrics.following} onClick={() => setActivityView("following")} />
                            <ProfileMetric label="粉丝" value={metrics.followers} onClick={() => setActivityView("followers")} />
                        </div>
                    </OceanGlassCard>
                </OceanReveal>

                <OceanStatusCluster
                    className={styles.statusBar}
                    label="个人主页状态"
                    items={[
                        { id: "profile", label: "资料状态", detail: publishedLoading ? "同步中" : publishedPage ? "已就绪" : "需要重试", tone: publishedLoading ? "info" : publishedPage ? "success" : "danger", loading: publishedLoading },
                        { id: "visibility", label: "公开主页", detail: summary?.publicProfileAvailable ? "可分享" : "尚未公开", tone: summary?.publicProfileAvailable ? "success" : "neutral" },
                        { id: "collection", label: activeTab === "published" ? "公开作品" : "喜欢记录", detail: `${activeTab === "published" ? metrics.published : metrics.liked} 项`, tone: "neutral" },
                    ]}
                />

                <OceanReveal delay={70}>
                    <OceanGlassCard as="section" variant="panel" className={styles.worksSurface} aria-label="个人主页作品">
                        <div className={styles.worksHeading}>
                            <div className={styles.headingCopy}>
                                <div className={styles.sectionEyebrow}>创作档案</div>
                                <h2 className={styles.sectionTitle}>我的作品</h2>
                                <p className={styles.sectionDescription}>查看你公开发布与收藏喜欢的内容。</p>
                            </div>
                            <div className={styles.tabs} role="tablist" aria-label="主页内容">
                                <ProfileTabButton active={activeTab === "published"} icon={<Grid3X3 className="size-4" />} label="已发布" count={metrics.published} onClick={() => setActiveTab("published")} />
                                <ProfileTabButton active={activeTab === "likes"} icon={<Heart className="size-4" />} label="我的喜欢" count={summary?.likedWorkCount || 0} onClick={() => setActiveTab("likes")} />
                            </div>
                        </div>

                        {activeTab === "published" ? (
                            <WorkCollection
                                loading={publishedLoading}
                                items={publishedPage?.items || []}
                                emptyTitle="暂未发布公开作品"
                                emptyDescription="使用资料身份发布并通过审核后，作品会显示在这里。"
                                emptyAction={
                                    <Link href="/works" className={styles.emptyAction}>
                                        <ImageIcon className="size-4" /> 发布作品
                                    </Link>
                                }
                                onOpen={setPreviewSlug}
                                onOpenAuthor={setCreatorUsername}
                            />
                        ) : (
                            <WorkCollection
                                loading={likedLoading}
                                items={likedPage?.items || []}
                                emptyTitle="暂未喜欢作品"
                                emptyDescription="你在作品广场点赞的公开作品会显示在这里，仅自己可见。"
                                emptyAction={
                                    <Link href="/community" className={styles.emptyAction}>
                                        <ExternalLink className="size-4" /> 浏览作品广场
                                    </Link>
                                }
                                onOpen={setPreviewSlug}
                                onOpenAuthor={setCreatorUsername}
                            />
                        )}

                        {activeTab === "published" && publishedPage?.nextCursor ? (
                            <div className={styles.loadMore}>
                                <Button className={styles.secondaryButton} loading={publishedMoreLoading} disabled={publishedMoreLoading} onClick={() => void loadMorePublished()}>
                                    加载更多
                                </Button>
                            </div>
                        ) : null}
                        {activeTab === "likes" && likedPage && likedPage.total > PAGE_SIZE ? (
                            <Pagination className={styles.pagination} size="small" current={likedPageNumber} pageSize={PAGE_SIZE} total={likedPage.total} showSizeChanger={false} onChange={setLikedPageNumber} />
                        ) : null}
                    </OceanGlassCard>
                </OceanReveal>
            </div>
            <PublicWorkPreviewModal slug={previewSlug || undefined} onClose={() => setPreviewSlug("")} onOpenCreator={setCreatorUsername} />
            <PublicCreatorModal username={creatorUsername || undefined} nextPath="/me" onClose={() => setCreatorUsername("")} />
            <CommunityActivityModal key={activityView || "closed"} view={activityView} onClose={() => setActivityView(undefined)} onChanged={refreshCommunitySummary} onOpenCreator={setCreatorUsername} onOpenWork={setPreviewSlug} />
            <OceanDialog
                className={styles.profileDialog}
                rootClassName={styles.profileDialogRoot}
                title="编辑个人主页"
                open={editOpen}
                okText="保存"
                cancelText="取消"
                confirmLoading={savingProfile}
                okButtonProps={{ disabled: !draftDisplayName.trim() }}
                destroyOnHidden
                onOk={() => void saveProfile()}
                onCancel={() => setEditOpen(false)}
            >
                <div className={styles.dialogBody}>
                    <ProfileAvatarUploader onUpdated={syncVisibleProfile} />
                    <label className={styles.dialogField}>
                        <span className={styles.dialogLabel}>昵称</span>
                        <Input className={styles.dialogInput} value={draftDisplayName} maxLength={40} showCount placeholder="输入主页显示昵称" onChange={(event) => setDraftDisplayName(event.target.value)} onPressEnter={() => void saveProfile()} />
                    </label>
                    <label className={styles.dialogField}>
                        <span className={styles.dialogLabel}>个人简介</span>
                        <Input.TextArea
                            className={styles.dialogInput}
                            value={draftBio}
                            maxLength={160}
                            showCount
                            autoSize={{ minRows: 3, maxRows: 5 }}
                            placeholder="介绍你的创作方向、擅长领域或常用风格"
                            onChange={(event) => setDraftBio(event.target.value)}
                        />
                    </label>
                </div>
            </OceanDialog>
        </main>
    );
}

function ProfileMetric({ label, value, onClick }: { label: string; value: number; onClick?: () => void }) {
    const Icon = label === "作品" ? ImageIcon : label === "获赞" ? Heart : label === "粉丝" ? Users : UserPlus;
    return (
        <OceanContentCard
            className={styles.metricCard}
            title={<span className={styles.metricValue}>{value}</span>}
            description={
                <span className={styles.metricLabel}>
                    <Icon className="size-3.5" aria-hidden="true" />
                    {label}
                </span>
            }
            media={
                <span className={styles.metricIcon}>
                    <Icon className="size-4" aria-hidden="true" />
                </span>
            }
            interactive={Boolean(onClick)}
            onOpen={onClick}
            aria-label={`${label} ${value}`}
            aria-haspopup={onClick ? "dialog" : undefined}
        />
    );
}

function ProfileTabButton({ active, icon, label, count, onClick }: { active: boolean; icon: React.ReactNode; label: string; count: number; onClick: () => void }) {
    return (
        <OceanUtilityControl
            type="button"
            className={styles.tabControl}
            icon={icon}
            label={
                <>
                    <span>{label}</span>
                    <span className={styles.tabCount}>{count}</span>
                </>
            }
            aria-label={`${label} ${count}`}
            role="tab"
            aria-selected={active}
            active={active}
            onClick={onClick}
        />
    );
}

function WorkCollection({
    loading,
    items,
    emptyTitle,
    emptyDescription,
    emptyAction,
    onOpen,
    onOpenAuthor,
}: {
    loading: boolean;
    items: PublicCreatorPage["items"];
    emptyTitle: string;
    emptyDescription: string;
    emptyAction: React.ReactNode;
    onOpen: (slug: string) => void;
    onOpenAuthor: (username: string) => void;
}) {
    if (loading && !items.length) {
        return <OceanLoadingShell className={styles.collectionLoading} label="正在加载作品" />;
    }
    if (!items.length) {
        return (
            <div className={styles.emptyState}>
                <SiteLogo logoUrl="/logo.svg" className={styles.emptyLogo} />
                <h2 className={styles.emptyTitle}>{emptyTitle}</h2>
                <p className={styles.emptyDescription}>{emptyDescription}</p>
                <div className={styles.emptyActionWrap}>{emptyAction}</div>
            </div>
        );
    }
    return (
        <ResponsiveMasonryGrid className={`${styles.workGrid} mt-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6`} ariaLabel="个人作品列表">
            {items.map((item) => (
                <PublicWorkGalleryCard key={item.slug} item={item} nextPath="/me" onOpen={() => onOpen(item.slug)} onOpenAuthor={onOpenAuthor} />
            ))}
        </ResponsiveMasonryGrid>
    );
}
