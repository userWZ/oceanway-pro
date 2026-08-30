import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Badge, Button, EmptyState, Field, Input, MediaFrame, Progress, StatusBadge, Tabs } from "@/components/ui";

describe("shared component foundation", () => {
    it("keeps action states semantic and accessible", () => {
        const markup = renderToStaticMarkup(
            <div>
                <Button variant="primary" loading>
                    开始创作
                </Button>
                <Button variant="ghost" disabled>
                    更多
                </Button>
                <StatusBadge tone="success">服务正常</StatusBadge>
            </div>,
        );

        expect(markup).toContain('data-ui="button"');
        expect(markup).toContain("color:var(--ocean-air-on-primary");
        expect(markup).toContain('aria-busy="true"');
        expect(markup).toContain("disabled");
        expect(markup).toContain('data-ui="status-badge"');
        expect(markup).toContain("服务正常");
    });

    it("renders field, invalid input and neutral badge without blue body text", () => {
        const markup = renderToStaticMarkup(
            <Field label="项目名称" hint="最多 80 个字符" error="名称不能为空" htmlFor="project-name">
                <Input id="project-name" invalid placeholder="输入名称" />
            </Field>,
        );

        expect(markup).toContain('data-ui="field"');
        expect(markup).toContain('aria-invalid="true"');
        expect(markup).toContain('data-ui="field-error"');
        expect(markup).toContain("名称不能为空");
        expect(renderToStaticMarkup(<Badge>中性标签</Badge>)).toContain('data-tone="neutral"');
    });

    it("forwards className to the input when no adornment shell is needed", () => {
        expect(renderToStaticMarkup(<Input className="custom-input" aria-label="名称" />)).toContain("custom-input");
    });

    it("exposes tabs, progress and media states as native semantics", () => {
        const markup = renderToStaticMarkup(
            <div>
                <Tabs
                    label="预览类型"
                    items={[
                        { value: "image", label: "图片", content: <MediaFrame state="ready" /> },
                        { value: "error", label: "错误", content: <MediaFrame state="error" /> },
                    ]}
                />
                <MediaFrame state="error" />
                <Progress value={40} label="项目进度 40%" />
                <EmptyState title="暂无内容" />
            </div>,
        );

        expect(markup).toContain('role="tablist"');
        expect(markup).toContain('role="tab"');
        expect(markup).toContain('role="tabpanel"');
        expect(markup).toContain('role="progressbar"');
        expect(markup).toContain('data-state="error"');
        expect(markup).toContain('data-ui="empty-state"');
    });

    it("renders explicit multimodal previews instead of treating every asset as an image", () => {
        const markup = renderToStaticMarkup(
            <div>
                <MediaFrame kind="image" src="/cover.webp" alt="封面" />
                <MediaFrame kind="video" src="/clip.mp4" poster="/poster.webp" />
                <MediaFrame kind="audio" src="/voice.mp3" mediaLabel="旁白" />
                <MediaFrame kind="audio" src="/voice.mp3" controls alt="旁白播放器" />
                <MediaFrame kind="document" mediaLabel="方案.pdf" />
            </div>,
        );

        expect(markup).toContain('<img src="/cover.webp"');
        expect(markup).toContain('<video src="/clip.mp4"');
        expect(markup).toContain('<audio src="/voice.mp3"');
        expect(markup).toContain('data-media-kind="document"');
        expect(markup).not.toContain('<img src="/clip.mp4"');
        expect(markup).not.toContain('<img src="/voice.mp3"');
    });

    it("only points the active tab at the rendered panel", () => {
        const markup = renderToStaticMarkup(
            <Tabs
                label="资源类型"
                items={[
                    { value: "image", label: "图片", content: <span>图片内容</span> },
                    { value: "video", label: "视频", content: <span>视频内容</span> },
                ]}
            />,
        );
        const tabs = [...markup.matchAll(/<button[^>]*role="tab"[^>]*>/g)].map((match) => match[0]);
        expect(tabs).toHaveLength(2);
        expect(tabs[0]).toContain("aria-controls=");
        expect(tabs[1]).not.toContain("aria-controls=");
    });
});
