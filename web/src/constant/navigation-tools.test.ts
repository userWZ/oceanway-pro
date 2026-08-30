import { describe, expect, it } from "vitest";

import { landingNavigationTools, navigationGroups, navigationToolForPathname, navigationTools, workspaceNavigationSections } from "./navigation-tools";

describe("user navigation order", () => {
    it("keeps the landing page entries in their dedicated order", () => {
        expect(landingNavigationTools).toEqual([
            { slug: "create", label: "Agent" },
            { slug: "drama", label: "短剧" },
            { slug: "gallery", label: "广场" },
        ]);
    });

    it("keeps the unified Agent as the only generation entry in workspace navigation", () => {
        expect(navigationGroups.map((group) => group.label)).toEqual(["创作", "项目", "资产", "社区", "开发者"]);
        expect(navigationTools.map((tool) => tool.slug)).not.toContain("image");
        expect(navigationTools.map((tool) => tool.slug)).not.toContain("video");
        expect(navigationTools.filter((tool) => tool.group === "developer").map((tool) => tool.slug)).toEqual(["models", "keys", "usage"]);
    });

    it("keeps published works and personal assets in the requested asset order", () => {
        expect(navigationTools.filter((tool) => tool.group === "assets").map((tool) => tool.label)).toEqual(["作品", "素材", "提示词", "词库"]);
        expect(navigationTools.filter((tool) => tool.group === "community").map((tool) => tool.label)).toEqual(["广场", "主页"]);
        expect(navigationTools.find((tool) => tool.group === "community")?.slug).toBe("community");
    });

    it("keeps the workspace sidebar groups ordered with the home-owned Agent surface", () => {
        expect(workspaceNavigationSections.map((section) => section.label)).toEqual(["工作台", "创作", "开发者", "更多"]);
        expect(workspaceNavigationSections[0].slugs).toEqual([]);
        expect(workspaceNavigationSections[1].slugs).toEqual(["canvas", "assets", "drama"]);
        expect(workspaceNavigationSections[2].slugs).toEqual(["models", "keys", "usage"]);

        const groupedSlugs = workspaceNavigationSections.flatMap((section) => section.slugs);
        expect(new Set(groupedSlugs).size).toBe(groupedSlugs.length);
        expect(groupedSlugs).toHaveLength(navigationTools.length - 1);
        expect(groupedSlugs).not.toContain("create");
    });

    it("maps the home route to the Agent destination after create route removal", () => {
        expect(navigationToolForPathname("/")?.slug).toBe("create");
    });
});
