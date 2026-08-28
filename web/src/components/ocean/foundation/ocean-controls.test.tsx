import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { OceanPagination, OceanRangeField, OceanSegmentedControl, buildPaginationItems } from "./ocean-controls";

describe("Ocean control atoms", () => {
    it("renders a token-backed range field with a labelled native input", () => {
        const markup = renderToStaticMarkup(<OceanRangeField id="blur" label="Blur Amount" description="背景柔化程度" value={0.55} min={0} max={1} step={0.01} formatValue={(value) => `${Math.round(value * 100)}%`} onValueChange={() => undefined} />);

        expect(markup).toContain('data-ocean-component="range-field"');
        expect(markup).toContain('type="range"');
        expect(markup).toContain('aria-label="Blur Amount"');
        expect(markup).toContain('aria-describedby="blur-description"');
        expect(markup).toContain('style="--ocean-range-progress:55%"');
        expect(markup).toContain(">55%</output>");
    });

    it("keeps segmented controls keyboard-addressable and honest without a callback", () => {
        const markup = renderToStaticMarkup(
            <OceanSegmentedControl
                label="创作模式"
                value="image"
                options={[
                    { value: "agent", label: "Agent", description: "智能编排" },
                    { value: "image", label: "图片", description: "视觉生成" },
                    { value: "video", label: "视频", disabled: true },
                ]}
            />,
        );

        expect(markup).toContain('data-ocean-component="segmented-control"');
        expect(markup).toContain('role="radiogroup"');
        expect(markup).toContain('role="radio"');
        expect(markup).toContain('aria-checked="true"');
        expect(markup).toContain('disabled=""');
        expect(markup).toContain('tabindex="-1"');
    });

    it("supports controlled selection callbacks for segmented controls", () => {
        const onValueChange = vi.fn();
        const markup = renderToStaticMarkup(
            <OceanSegmentedControl
                value="all"
                options={[
                    { value: "all", label: "全部" },
                    { value: "image", label: "图片" },
                ]}
                onValueChange={onValueChange}
            />,
        );

        expect(markup).toContain('aria-label="选项"');
        expect(markup).toContain('data-orientation="horizontal"');
        expect(onValueChange).not.toHaveBeenCalled();
    });

    it("builds bounded pagination ranges with ellipses", () => {
        expect(buildPaginationItems(1, 4)).toEqual([1, 2, 3, 4]);
        expect(buildPaginationItems(5, 12)).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 12]);
        expect(buildPaginationItems(10, 12)).toEqual([1, "ellipsis", 9, 10, 11, 12]);
    });

    it("renders pagination semantics and reduced-motion/high-contrast fallbacks", async () => {
        const markup = renderToStaticMarkup(<OceanPagination currentPage={3} totalPages={12} onPageChange={() => undefined} label="作品分页" />);
        const styles = await readFile(resolve(process.cwd(), "src/components/ocean/foundation/ocean-controls.module.css"), "utf8");

        expect(markup).toContain('data-ocean-component="pagination"');
        expect(markup).toContain('aria-label="作品分页"');
        expect(markup).toContain('aria-current="page"');
        expect(markup).toContain('aria-label="上一页"');
        expect(markup).toContain('aria-label="下一页"');
        expect(styles).toContain("prefers-reduced-motion: reduce");
        expect(styles).toContain("prefers-reduced-transparency: reduce");
        expect(styles).toContain("forced-colors: active");
        expect(styles).toContain("CanvasText");
    });
});
