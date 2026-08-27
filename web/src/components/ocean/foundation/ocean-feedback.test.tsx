import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/ui";

import { OceanCheckbox, OceanNotice, OceanSwitch, OceanTooltip } from "./ocean-feedback";

describe("Ocean feedback and settings atoms", () => {
    it("renders notice semantics, tone and an explicit dismiss action", () => {
        const markup = renderToStaticMarkup(<OceanNotice tone="danger" title="生成失败" description="请稍后重试。" dismissible onDismiss={() => undefined} action={<Button size="sm">重试</Button>} />);

        expect(markup).toContain('data-ocean-component="notice"');
        expect(markup).toContain('data-tone="danger"');
        expect(markup).toContain('role="alert"');
        expect(markup).toContain('aria-live="assertive"');
        expect(markup).toContain('aria-label="关闭提示"');
        expect(markup).toContain("生成失败");
    });

    it("keeps tooltip content associated with a focusable trigger", () => {
        const markup = renderToStaticMarkup(
            <OceanTooltip content="打开设置" side="right">
                <button type="button">设置</button>
            </OceanTooltip>,
        );

        const tooltipId = markup.match(/id="(ocean-tooltip-[^"]+)"/)?.[1];
        expect(tooltipId).toBeTruthy();
        expect(markup).toContain(`aria-describedby="${tooltipId}"`);
        expect(markup).toContain('role="tooltip"');
        expect(markup).toContain('data-side="right"');
    });

    it("exposes switch and checkbox native interaction contracts", () => {
        const markup = renderToStaticMarkup(
            <div>
                <OceanSwitch label="自动整理" description="只改变展示偏好。" checked />
                <OceanCheckbox label="选择素材" description="加入当前上下文。" indeterminate />
            </div>,
        );

        expect(markup).toContain('data-ocean-component="switch"');
        expect(markup).toContain('role="switch"');
        expect(markup).toContain('aria-checked="true"');
        expect(markup).toContain('data-ocean-component="checkbox"');
        expect(markup).toContain('type="checkbox"');
        expect(markup).toContain('data-indeterminate="true"');
        expect(markup).toContain("选择素材");
    });

    it("provides static, high-contrast and reduced-motion fallbacks", async () => {
        const styles = await readFile(resolve(process.cwd(), "src/components/ocean/foundation/ocean-feedback.module.css"), "utf8");

        expect(styles).toContain("prefers-reduced-motion: reduce");
        expect(styles).toContain("prefers-reduced-transparency: reduce");
        expect(styles).toContain("forced-colors: active");
        expect(styles).toContain("transition: none");
        expect(styles).toContain("CanvasText");
    });
});
