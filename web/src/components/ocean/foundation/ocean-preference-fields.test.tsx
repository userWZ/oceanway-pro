import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { OceanPositiveNumberField, OceanSuggestedPositiveIntegerField, OceanSwitchPreference, OceanVideoQualityField, normalizeOceanPositiveInteger, normalizeOceanPositiveNumber, normalizeOceanVideoQuality } from "./ocean-preference-fields";

describe("Ocean preference fields", () => {
    it("renders preset and custom video quality choices without a business dependency", () => {
        const markup = renderToStaticMarkup(
            <OceanVideoQualityField
                value="4K"
                options={[
                    { value: "720p", label: "高清 720p", shortLabel: "720p" },
                    { value: "1080p", label: "全高清 1080p", shortLabel: "1080p" },
                ]}
                onValueChange={() => undefined}
            />,
        );

        expect(markup).toContain('data-ocean-component="video-quality-field"');
        expect(markup).toContain('data-custom-selected="true"');
        expect(markup).toContain('role="radiogroup"');
        expect(markup).toContain('aria-label="输入自定义视频清晰度"');
        expect(markup).toContain('value="4K"');
        expect(markup).not.toContain("antd");
    });

    it("renders safe-integer presets and an explicitly labelled custom input", () => {
        const markup = renderToStaticMarkup(
            <OceanSuggestedPositiveIntegerField
                label="时长"
                ariaLabel="输入视频时长"
                value={12}
                suffix="秒"
                options={[
                    { value: 5, label: "5 秒" },
                    { value: 10, label: "10 秒" },
                ]}
                onValueChange={() => undefined}
            />,
        );

        expect(markup).toContain('data-ocean-component="suggested-positive-integer-field"');
        expect(markup).toContain('data-custom-selected="true"');
        expect(markup).toContain('aria-label="输入视频时长"');
        expect(markup).toContain('inputMode="numeric"');
        expect(markup).toContain("秒");
    });

    it("keeps open number and switch fields presentational and honest without callbacks", () => {
        const numberMarkup = renderToStaticMarkup(<OceanPositiveNumberField label="采样强度" ariaLabel="输入采样强度" value={1.25} suffix="x" />);
        const switchMarkup = renderToStaticMarkup(<OceanSwitchPreference label="自动增强" checked />);

        expect(numberMarkup).toContain('data-ocean-component="positive-number-field"');
        expect(numberMarkup).toContain('data-disabled="true"');
        expect(numberMarkup).toContain('disabled=""');
        expect(switchMarkup).toContain('data-ocean-component="switch"');
        expect(switchMarkup).toContain('data-ocean-component="switch-preference"');
        expect(switchMarkup).toContain('role="switch"');
        expect(switchMarkup).toContain('disabled=""');
    });

    it("normalizes only the minimal source rules and leaves product limits to adapters", () => {
        expect(normalizeOceanVideoQuality(" 4K ")).toBe("4K");
        expect(normalizeOceanVideoQuality(null)).toBe("");
        expect(normalizeOceanPositiveInteger("12")).toBe(12);
        expect(normalizeOceanPositiveInteger(1.5)).toBe(0);
        expect(normalizeOceanPositiveInteger(Number.MAX_SAFE_INTEGER + 1)).toBe(0);
        expect(normalizeOceanPositiveNumber("1.25")).toBe(1.25);
        expect(normalizeOceanPositiveNumber(0)).toBe(0);
        expect(normalizeOceanPositiveNumber(Number.POSITIVE_INFINITY)).toBe(0);
    });

    it("uses Ocean tokens and ships motion, transparency and forced-colors fallbacks", async () => {
        const source = await readFile(resolve(process.cwd(), "src/components/ocean/foundation/ocean-preference-fields.module.css"), "utf8");
        const component = await readFile(resolve(process.cwd(), "src/components/ocean/foundation/ocean-preference-fields.tsx"), "utf8");

        expect(source).toContain("var(--ocean-air-text)");
        expect(source).toContain("var(--ocean-glass-control-edge)");
        expect(source).toContain("prefers-reduced-motion: reduce");
        expect(source).toContain("prefers-reduced-transparency: reduce");
        expect(source).toContain("forced-colors: active");
        expect(source).toContain("CanvasText");
        expect(component).not.toContain('from "antd"');
        expect(component).not.toMatch(/#[0-9a-f]{3,8}/i);
    });
});
