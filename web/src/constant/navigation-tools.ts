import { Activity, BookMarked, Boxes, Clapperboard, Compass, FileText, GalleryVerticalEnd, Images, KeyRound, Maximize2, Sparkles, UserRound } from "lucide-react";

export const navigationGroups = [
    { id: "create", label: "创作" },
    { id: "projects", label: "项目" },
    { id: "assets", label: "资产" },
    { id: "community", label: "社区" },
    { id: "developer", label: "开发者" },
] as const;

export const landingNavigationTools = [
    { slug: "create", label: "Agent" },
    { slug: "drama", label: "短剧" },
    { slug: "gallery", label: "广场" },
] as const;

export const navigationTools = [
    {
        slug: "create",
        label: "Agent",
        description: "统一创作入口",
        group: "create",
        icon: Sparkles,
        primary: true,
    },
    {
        slug: "canvas",
        label: "画布",
        description: "节点式多媒体创作",
        group: "projects",
        icon: Maximize2,
    },
    {
        slug: "drama",
        label: "短剧",
        description: "剧本、分镜与成片",
        group: "projects",
        icon: Clapperboard,
    },
    {
        slug: "works",
        label: "作品",
        description: "发布、审核与分享",
        group: "assets",
        icon: GalleryVerticalEnd,
    },
    {
        slug: "assets",
        label: "素材",
        description: "图片、视频与音频",
        group: "assets",
        icon: Images,
    },
    {
        slug: "my-prompts",
        label: "提示词",
        description: "个人提示词",
        group: "assets",
        icon: BookMarked,
    },
    {
        slug: "prompts",
        label: "词库",
        description: "公共提示词",
        group: "assets",
        icon: FileText,
    },
    {
        slug: "community",
        label: "广场",
        description: "发现公开作品",
        group: "community",
        icon: Compass,
    },
    {
        slug: "me",
        label: "主页",
        description: "已发布与我的喜欢",
        group: "community",
        icon: UserRound,
    },
    {
        slug: "models",
        label: "模型广场",
        description: "公开模型与能力",
        group: "developer",
        icon: Boxes,
    },
    {
        slug: "keys",
        label: "API 与密钥",
        description: "通用 API 接入凭据",
        group: "developer",
        icon: KeyRound,
    },
    {
        slug: "usage",
        label: "用量",
        description: "请求计量与消费明细",
        group: "developer",
        icon: Activity,
    },
] as const;

export type NavigationToolSlug = (typeof navigationTools)[number]["slug"];
export type NavigationGroupId = (typeof navigationGroups)[number]["id"];

/**
 * The compact workspace IA shared by the desktop sidebar and mobile drawer.
 * Keep this list intentionally smaller than the complete feature registry:
 * secondary discovery surfaces live behind “更多” so the primary destinations
 * remain scannable while the developer surfaces stay easy to find.
 */
export const workspaceNavigationSections = [
    // Home owns the Agent command and conversation result surface; it is the
    // only route represented by the Agent navigation item.
    { id: "workspace", label: "工作台", slugs: [] },
    { id: "creation", label: "创作", slugs: ["canvas", "assets", "drama"] },
    { id: "developer", label: "开发者", slugs: ["models", "keys", "usage"] },
    { id: "more", label: "更多", slugs: ["works", "my-prompts", "prompts", "community", "me"] },
] as const satisfies ReadonlyArray<{ id: string; label: string; slugs: readonly NavigationToolSlug[] }>;

export type WorkspaceNavigationSectionId = (typeof workspaceNavigationSections)[number]["id"];

/** Labels used by the product shell; the registry keeps shorter route names for cards and metadata. */
export const workspaceNavigationToolLabels: Partial<Record<NavigationToolSlug, string>> = {
    create: "Agent",
    canvas: "创作画布",
    assets: "素材库",
    drama: "项目",
};

export function navigationToolForPathname(pathname: string) {
    if (pathname === "/") return navigationTools.find((tool) => tool.slug === "create");
    const slug = pathname.split("/").filter(Boolean)[0];
    return navigationTools.find((tool) => tool.slug === slug);
}
