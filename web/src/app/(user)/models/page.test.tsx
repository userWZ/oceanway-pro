import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");

describe("models page Ocean Foundation contract", () => {
    it("keeps the typed OceanWay listing boundary and current-page search semantics", () => {
        expect(source).toContain('listDeveloperModels({ capability: capability === "all" ? undefined : capability, limit, offset }, signal)');
        expect(source).toContain('placeholder="在当前页搜索模型"');
        expect(source).toContain("搜索仅作用于当前已加载页");
        expect(source).not.toContain("listDeveloperModels({ q:");
    });

    it("uses shared Ocean surfaces and preserves explicit async states", () => {
        expect(source).toContain("OceanGlassSurface");
        expect(source).toContain("OceanGlassCard");
        expect(source).toContain("OceanReveal");
        expect(source).toContain('aria-busy="true"');
        expect(source).toContain('role="alert"');
        expect(source).toContain("没有匹配的模型");
        expect(source).toContain("上一页");
        expect(source).toContain("下一页");
    });

    it("keeps the page constrained for narrow viewports and reduced motion", () => {
        expect(source).toContain("min-w-0");
        expect(source).toContain("motion-safe:animate-pulse");
        expect(source).toContain("flex-wrap");
    });
});
