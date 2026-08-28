import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("canvas list Ocean Foundation contract", () => {
    it("uses the shared shell primitives without moving canvas state into the page", async () => {
        const [page, card] = await Promise.all([readFile(resolve(process.cwd(), "src/app/(user)/canvas/page.tsx"), "utf8"), readFile(resolve(process.cwd(), "src/app/(user)/canvas/components/canvas-project-card.tsx"), "utf8")]);

        expect(page).toContain('data-ocean-page="canvas-list"');
        expect(page).toContain("OceanGlassCard");
        expect(page).toContain("OceanStatusCluster");
        expect(page).toContain("OceanReveal");
        expect(page).toContain("OceanLoadingShell");
        expect(page).toContain("hydrate(true, nextPage)");
        expect(page).toContain("importCanvas");
        expect(page).toContain("exportSelectedProjects");
        expect(page).not.toContain("OceanCanvasKit");
        expect(page).not.toContain("bg-background");

        expect(card).toContain("OceanUtilityControl");
        expect(card).toContain("toggleSelected(project.id");
        expect(card).toContain("startEditing(project.id, project.title)");
        expect(card).toContain("setDeleteIds([project.id])");
        expect(card).toContain("event.stopPropagation()");
        expect(card).toContain("/canvas/${project.id}");
    });

    it("keeps the list visual contract neutral and responsive", async () => {
        const css = await readFile(resolve(process.cwd(), "src/app/(user)/canvas/canvas-list.module.css"), "utf8");
        expect(css).toContain("--ocean-air-text");
        expect(css).toContain("--ocean-glass-control-edge");
        expect(css).toContain("@media (max-width: 640px)");
        expect(css).toContain("@media (prefers-reduced-motion: reduce)");
        expect(css).toContain("@media (forced-colors: active)");
        expect(css).not.toContain("#615cff");
        expect(css).not.toContain("text-blue");
    });
});
