import { access, readdir } from "node:fs/promises";
import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { componentManifest, componentManifestStats, vozebAppManifest, vozebSourceManifest } from "./component-manifest";

describe("VOZEB component manifest", () => {
    it("keeps every original runtime component visible in the lab", () => {
        expect(vozebSourceManifest).toHaveLength(94);
        expect(vozebAppManifest).toHaveLength(62);
        expect(new Set(vozebSourceManifest.map((entry) => entry.sourcePath)).size).toBe(94);
        expect(new Set(vozebAppManifest.map((entry) => entry.sourcePath)).size).toBe(62);
        expect(vozebSourceManifest.some((entry) => entry.sourcePath === "agent/agent-markdown.tsx" && entry.readiness === "built")).toBe(true);
        expect(vozebSourceManifest.some((entry) => entry.sourcePath === "video-settings-panel.tsx" && entry.readiness === "legacy")).toBe(true);
        expect(componentManifest.some((entry) => entry.sourcePath === "admin/admin-retail-migration-section.tsx" && entry.id === "ocean-admin-operations-boundary" && entry.source === "oceanway")).toBe(true);
        expect(componentManifest.some((entry) => entry.sourcePath === "layout/ocean-particle-background.tsx" && entry.readiness === "legacy")).toBe(true);
        for (const id of [
            "pattern-asset-browser",
            "pattern-prompt-browser",
            "pattern-work-gallery",
            "pattern-admin-kit",
            "pattern-canvas-kit",
            "pattern-drama-kit",
            "pattern-auth-kit",
            "ocean-range-field",
            "ocean-segmented-control",
            "ocean-pagination",
            "ocean-video-quality-field",
            "ocean-suggested-positive-integer-field",
            "ocean-positive-number-field",
            "ocean-switch-preference",
            "ocean-prompt-card",
            "ocean-prompt-detail",
            "ocean-media-browser",
        ]) {
            expect(componentManifest.find((entry) => entry.id === id)?.readiness).toBe("built");
        }
    });

    it("counts foundation, planned and source entries from one list", () => {
        expect(componentManifestStats.total).toBe(componentManifest.length);
        expect(componentManifestStats).toMatchObject({
            total: 245,
            built: 99,
            candidate: 41,
            domain: 94,
            controller: 9,
            legacy: 2,
            planned: 0,
        });
        expect(componentManifestStats.planned).toBe(0);
        expect(componentManifestStats.candidate + componentManifestStats.domain + componentManifestStats.controller + componentManifestStats.legacy + componentManifestStats.planned).toBeLessThanOrEqual(componentManifestStats.total);
        expect(new Set(componentManifest.map((entry) => entry.id)).size).toBe(componentManifest.length);
    });

    it("labels adapted React Bits sources as extracted references instead of direct imports", () => {
        const reactBitsEntries = componentManifest.filter((entry) => entry.source === "react-bits");
        expect(reactBitsEntries).toHaveLength(27);
        expect(reactBitsEntries.filter((entry) => entry.reuse === "extract")).toHaveLength(15);
        expect(reactBitsEntries.filter((entry) => entry.reuse === "reference")).toHaveLength(12);
        expect(reactBitsEntries.filter((entry) => entry.reuse === "direct")).toEqual([]);
        expect(componentManifest.find((entry) => entry.id === "ocean-ambient-background")?.reuse).toBe("reference");
        expect(componentManifest.find((entry) => entry.id === "react-bits-molten-metal")?.reuse).toBe("extract");
    });

    it("keeps every VOZEB source path resolvable", async () => {
        const sourcePaths = vozebSourceManifest.map((entry) => resolve(process.cwd(), "src/components", entry.sourcePath ?? ""));
        const appPaths = vozebAppManifest.map((entry) => resolve(process.cwd(), "src", entry.sourcePath ?? ""));

        await expect(Promise.all([...sourcePaths, ...appPaths].map((path) => access(path)))).resolves.toHaveLength(156);
    });

    it("keeps the current VOZEB/Ocean source inventory in filesystem parity", async () => {
        const componentsRoot = fileURLToPath(new URL("../", import.meta.url));
        const appRoot = fileURLToPath(new URL("../../app/", import.meta.url));
        const sourceExclusions = new Set([
            "admin/admin-retail-migration-section.tsx",
            "layout/ocean-particle-background.tsx",
            "ui/avatar.tsx",
            "ui/badge.tsx",
            "ui/button.tsx",
            "ui/empty-state.tsx",
            "ui/field.tsx",
            "ui/icon-button.tsx",
            "ui/input.tsx",
            "ui/loading-state.tsx",
            "ui/media-frame.tsx",
            "ui/progress.tsx",
            "ui/react-bits-glass-surface.tsx",
            "ui/section.tsx",
            "ui/skeleton.tsx",
            "ui/status.tsx",
            "ui/surface.tsx",
            "ui/tabs.tsx",
            "ui/textarea.tsx",
        ]);

        const sourceFiles = (await collectRuntimeTsx(componentsRoot)).filter((path) => !path.startsWith("ocean/") && !sourceExclusions.has(path)).sort();
        const sourceManifestPaths = vozebSourceManifest.map((entry) => entry.sourcePath ?? "").sort();
        expect(sourceFiles).toEqual(sourceManifestPaths);

        const appFiles = (await collectRuntimeTsx(appRoot)).filter((path) => !path.startsWith("components/") && path.includes("/components/")).sort();
        const appManifestPaths = vozebAppManifest.map((entry) => (entry.sourcePath ?? "").replace(/^app\//, "")).sort();
        expect(appFiles).toEqual(appManifestPaths);

        await expect(Promise.all(Array.from(sourceExclusions, (path) => access(resolve(componentsRoot, path))))).resolves.toHaveLength(sourceExclusions.size);
    });
});

async function collectRuntimeTsx(root: string, current = root): Promise<string[]> {
    const entries = await readdir(current, { withFileTypes: true });
    const files = await Promise.all(
        entries.map(async (entry) => {
            const absolutePath = resolve(current, entry.name);
            if (entry.isDirectory()) return collectRuntimeTsx(root, absolutePath);
            if (!entry.isFile() || !entry.name.endsWith(".tsx") || entry.name.endsWith(".test.tsx")) return [];
            return [relative(root, absolutePath).split("\\").join("/")];
        }),
    );
    return files.flat();
}
