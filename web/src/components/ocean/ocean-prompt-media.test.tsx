import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { OceanMediaBrowser, OceanPromptCard, OceanPromptDetail } from "./index";

const prompt = {
    id: "prompt-1",
    title: "清透海岸品牌视觉",
    content: "以清晨海岸为灵感，保留克制留白与蓝灰层次。",
    category: "品牌",
    tags: ["海岸", "留白"],
    updatedLabel: "刚刚",
    createdLabel: "今天",
    cover: { src: "/cover.webp", alt: "海岸参考" },
} as const;

describe("Ocean prompt and media view-model components", () => {
    it("renders a prompt card with explicit action boundaries and no nested controls", () => {
        const onOpen = vi.fn();
        const onAction = vi.fn();
        const markup = renderToStaticMarkup(<OceanPromptCard item={prompt} layout="compact" selected onOpen={onOpen} onAction={onAction} actionLabel="插入提示词" actionAriaLabel="插入" />);

        expect(markup).toContain('data-ocean-pattern="prompt-card"');
        expect(markup).toContain('data-layout="compact"');
        expect(markup).toContain('data-selected="true"');
        expect(markup).toContain('aria-label="打开 清透海岸品牌视觉"');
        expect(markup).toContain('aria-label="插入 清透海岸品牌视觉"');
        expect(markup).toContain('role="button"');
        expect(markup.match(/<button/g)?.length).toBe(1);
        expect(onOpen).not.toHaveBeenCalled();
        expect(onAction).not.toHaveBeenCalled();
    });

    it("keeps prompt detail as a surface and exposes callbacks without owning a dialog", () => {
        const markup = renderToStaticMarkup(<OceanPromptDetail prompt={prompt} onAction={() => undefined} onSave={() => undefined} motion />);

        expect(markup).toContain('data-ocean-pattern="prompt-detail"');
        expect(markup).toContain('data-ocean-motion="reveal"');
        expect(markup).toContain("复制提示词");
        expect(markup).toContain("加入我的素材");
        expect(markup).toContain("创建：今天");
        expect(markup).toContain("更新：刚刚");
        expect(markup).not.toContain("ant-modal");
    });

    it("supports multimodal media rails with truthful kinds and bounded selection", () => {
        const markup = renderToStaticMarkup(
            <OceanMediaBrowser
                title="媒体参考"
                activeId="wave"
                items={[
                    { id: "wave", kind: "image", src: "/wave.webp", label: "海浪" },
                    { id: "clip", kind: "video", poster: "/clip-poster.webp", label: "短片" },
                    { id: "voice", kind: "audio", src: "/voice.mp3", label: "旁白" },
                    { id: "brief", kind: "document", label: "方案" },
                ]}
            />,
        );

        expect(markup).toContain('data-ocean-pattern="media-browser"');
        expect(markup).toContain('data-media-count="4"');
        expect(markup).toContain('data-active-media-id="wave"');
        expect(markup).toContain('aria-label="媒体缩略图"');
        expect(markup).toContain('aria-label="查看 短片 2"');
        expect(markup).toContain('data-media-kind="audio"');
        expect(markup).toContain('data-media-kind="document"');
        expect(markup).not.toContain("removeAttribute");

        const videoMarkup = renderToStaticMarkup(<OceanMediaBrowser activeId="clip" items={[{ id: "clip", kind: "video", src: "/clip.mp4", poster: "/clip-poster.webp", label: "短片" }]} />);
        expect(videoMarkup).toContain("<video");
        expect(videoMarkup).toContain('data-media-kind="video"');
        expect(videoMarkup).toContain('preload="metadata"');
    });

    it("keeps empty and reduced-preview states visible without callbacks", () => {
        const emptyMarkup = renderToStaticMarkup(<OceanMediaBrowser items={[]} state="empty" emptyLabel="暂无素材" />);
        const loadingMarkup = renderToStaticMarkup(<OceanMediaBrowser items={[]} state="loading" />);
        const titledLoadingMarkup = renderToStaticMarkup(<OceanMediaBrowser items={[]} state="loading" title="媒体参考" />);
        const implicitEmptyMarkup = renderToStaticMarkup(<OceanMediaBrowser items={[]} state="ready" title="空媒体" />);
        const disabledMarkup = renderToStaticMarkup(<OceanMediaBrowser items={[{ id: "wave", kind: "image", label: "海浪" }]} disabled motion={false} />);

        expect(emptyMarkup).toContain('data-media-state="empty"');
        expect(emptyMarkup).toContain("暂无素材");
        expect(loadingMarkup).toContain('data-media-state="loading"');
        expect(loadingMarkup).toContain("正在加载媒体");
        expect(loadingMarkup).toContain('role="status"');
        expect(titledLoadingMarkup).toContain('aria-labelledby="');
        expect(titledLoadingMarkup).toContain("媒体参考");
        expect(implicitEmptyMarkup).toContain('data-media-state="empty"');
        expect(disabledMarkup).toContain('data-ocean-effect-disabled="true"');
        expect(disabledMarkup).toContain('data-media-state="ready"');
        expect(disabledMarkup).toContain('aria-label="查看 海浪 1"');
    });
});
