import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { Asset } from "@/stores/use-asset-store";

import { AssetCard } from "./asset-elements";

const imageAsset: Asset = {
    id: "asset-image-1",
    kind: "image",
    title: "新品主视觉",
    coverUrl: "/api/reference-assets/image-1",
    tags: ["商品", "主视觉", "夏季"],
    source: "手动添加",
    note: "用于首页横幅",
    createdAt: "2026-08-28T00:00:00.000Z",
    updatedAt: "2026-08-28T00:00:00.000Z",
    data: {
        dataUrl: "/api/reference-assets/image-1",
        serverUrl: "/api/reference-assets/image-1",
        storageKey: "asset/image-1",
        width: 1600,
        height: 900,
        bytes: 240_000,
        mimeType: "image/webp",
    },
};

describe("assets Ocean Foundation contract", () => {
    it("connects the page to shared surfaces without moving asset behavior", async () => {
        const page = await readFile(resolve(process.cwd(), "src/app/(user)/assets/page.tsx"), "utf8");

        expect(page).toContain('data-ocean-page="assets"');
        expect(page).toContain("OceanGlassCard");
        expect(page).toContain("OceanStatusCluster");
        expect(page).toContain("OceanLoadingShell");
        expect(page).toContain("OceanReveal");
        expect(page).toContain("useAssetPage({ userId, page, pageSize, kind: kindFilter, keyword })");
        expect(page).toContain("listAllLibraryAssets");
        expect(page).toContain("readAssetPackage");
        expect(page).toContain("updateAsset(editingAsset.id, asset)");
        expect(page).toContain("removeAsset(deletingAsset.id)");
        expect(page).toContain("sourceType=media&sourceId=");
        expect(page).toContain("OceanDialog");
        expect(page).not.toContain("CompactEmptyState");
        expect(page).not.toContain("bg-background");
        expect(page).not.toContain("text-blue");
    });

    it("uses content-first card and neutral action controls for each media kind", () => {
        const opened: string[] = [];
        const markup = renderToStaticMarkup(
            <AssetCard
                asset={imageAsset}
                onOpen={() => opened.push("open")}
                onEdit={() => opened.push("edit")}
                onCopy={() => opened.push("copy")}
                onDownload={() => opened.push("download")}
                onDelete={() => opened.push("delete")}
                onPublish={() => opened.push("publish")}
            />,
        );

        expect(markup).toContain('data-ocean-pattern="asset-card"');
        expect(markup).toContain('data-ocean-component="content-card"');
        expect(markup).toContain('data-asset-kind="image"');
        expect(markup).toContain('aria-label="查看 新品主视觉"');
        expect(markup).toContain('aria-label="编辑 新品主视觉"');
        expect(markup).toContain('aria-label="下载 新品主视觉"');
        expect(markup).toContain('aria-label="发布 新品主视觉"');
        expect(markup).toContain('aria-label="删除 新品主视觉"');
        expect(markup).not.toContain("bg-stone");
        expect(opened).toEqual([]);
    });

    it("keeps page styles tokenized and provides responsive accessibility fallbacks", async () => {
        const [pageStyles, elementStyles] = await Promise.all([readFile(resolve(process.cwd(), "src/app/(user)/assets/assets-page.module.css"), "utf8"), readFile(resolve(process.cwd(), "src/app/(user)/assets/asset-elements.module.css"), "utf8")]);
        const css = `${pageStyles}\n${elementStyles}`;

        expect(css).toContain("--ocean-air-text");
        expect(css).toContain("--ocean-glass-control-edge");
        expect(css).toContain("@media (max-width: 760px)");
        expect(css).toContain("@media (prefers-reduced-motion: reduce)");
        expect(css).toContain("@media (prefers-reduced-transparency: reduce)");
        expect(css).toContain("@media (forced-colors: active)");
        expect(css).not.toContain("#615cff");
        expect(css).not.toContain("text-blue");
        expect(css).not.toContain("linear-gradient");
    });
});
