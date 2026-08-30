import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
    OceanCanvasStage,
    OceanContentCard,
    OceanContextRail,
    OceanCountUp,
    OceanDataTable,
    OceanFilterBar,
    OceanGradientText,
    OceanGradualBlur,
    OceanGlassCard,
    OceanLoadingShell,
    OceanLogoLoop,
    OceanPixelSwap,
    OceanRotatingText,
    OceanScrollExpand,
    OceanStatusCluster,
    OceanUtilityControl,
} from "./index";

describe("Ocean Foundation v1 contracts", () => {
    it("renders the shared layout/state primitives with stable hooks", () => {
        const markup = renderToStaticMarkup(
            <div>
                <OceanUtilityControl label="更多" />
                <OceanContentCard title="最近画布" description="3 个节点" meta="刚刚" />
                <OceanContextRail title="项目上下文">
                    <span>通知摘要</span>
                </OceanContextRail>
                <OceanStatusCluster items={[{ id: "service", label: "服务正常", detail: "在线", tone: "success" }]} />
                <OceanLoadingShell label="准备中" />
                <OceanCanvasStage toolbar={<OceanUtilityControl label="添加" />} />
                <OceanGlassCard material={{ blurAmount: 0.7, saturation: 118 }}>
                    <span>自定义材质</span>
                </OceanGlassCard>
            </div>,
        );

        for (const component of ["utility-control", "content-card", "context-rail", "status-cluster", "loading-shell", "canvas-stage"]) {
            expect(markup).toContain(`data-ocean-component="${component}"`);
        }
        expect(markup).toContain('role="status"');
        expect(markup).toContain('aria-busy="true"');
        expect(markup).toContain('role="toolbar"');
        expect(markup).toContain('data-ocean-glass-material="custom"');
    });

    it("keeps filter and table semantics explicit for keyboard and state transitions", () => {
        const filter = renderToStaticMarkup(
            <OceanFilterBar
                label="状态"
                value="ready"
                options={[
                    { value: "ready", label: "就绪", count: 2 },
                    { value: "empty", label: "空态", disabled: true },
                ]}
            />,
        );
        const table = renderToStaticMarkup(<OceanDataTable rowKey="id" dataSource={[]} columns={[{ title: "名称", dataIndex: "name" }]} emptyState={<span>暂无数据</span>} />);

        expect(filter).toContain('role="radiogroup"');
        expect(filter).toContain('aria-orientation="horizontal"');
        expect(filter).toContain('role="radio"');
        expect(filter).toContain('aria-checked="true"');
        expect(filter).toContain('disabled=""');
        expect(table).toContain('data-ocean-component="data-table"');
        expect(table).toContain('data-ocean-state="empty"');
        expect(table).toContain("暂无数据");
    });

    it("gives interactive content cards a native keyboard target without nesting controls", () => {
        const staticMarkup = renderToStaticMarkup(<OceanContentCard title="静态" />);
        const interactiveMarkup = renderToStaticMarkup(<OceanContentCard title="可打开" interactive onOpen={() => undefined} action={<button type="button">更多</button>} />);

        expect(staticMarkup).not.toContain('role="button"');
        expect(staticMarkup).not.toContain("<button");
        expect(interactiveMarkup).toContain('<button type="button"');
        expect(interactiveMarkup).not.toContain("aria-pressed=");
        expect(interactiveMarkup).toContain(">更多</button>");
    });

    it("exposes lightweight React Bits adapters with readable static fallbacks", () => {
        const markup = renderToStaticMarkup(
            <div>
                <OceanCountUp to={128} />
                <OceanGradientText>OCEAN AIR</OceanGradientText>
                <OceanGradualBlur>
                    <span>滚动内容</span>
                </OceanGradualBlur>
                <OceanLogoLoop items={["OceanWay", "VOZEB"]} />
                <OceanPixelSwap front={<span>前景</span>} back={<span>后景</span>} />
                <OceanRotatingText items={["第一条", "第二条"]} />
                <OceanScrollExpand>
                    <span>详情图</span>
                </OceanScrollExpand>
            </div>,
        );

        for (const motion of ["count-up", "gradient-text", "gradual-blur", "logo-loop", "pixel-swap", "rotating-text", "scroll-expand"]) {
            expect(markup).toContain(`data-ocean-motion="${motion}"`);
        }
        expect(markup).toContain("128");
        expect(markup).toContain("第一条");
        expect(markup).toContain("OceanWay");
    });
});
