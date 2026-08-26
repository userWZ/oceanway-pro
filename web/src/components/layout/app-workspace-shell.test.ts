import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { isFullscreenWorkspacePath } from "./app-workspace-path";

describe("workspace sidebar", () => {
    it("starts expanded and keeps scrolling without a visible scrollbar", async () => {
        const [shell, sidebar] = await Promise.all([readFile(resolve(process.cwd(), "src/components/layout/app-workspace-shell.tsx"), "utf8"), readFile(resolve(process.cwd(), "src/components/layout/app-sidebar.tsx"), "utf8")]);

        expect(shell).toContain("const [sidebarExpanded, setSidebarExpanded] = useState(true)");
        expect(shell).toContain("expanded={sidebarExpanded}");
        expect(sidebar).toContain('expanded ? "w-[248px]" : "w-[76px]"');
        expect(sidebar).toContain("hide-scrollbar min-h-0 flex-1 overflow-y-auto");
        expect(sidebar).not.toContain("thin-scrollbar min-h-0 flex-1 overflow-y-auto");
        expect(sidebar).toContain('<CircleHelp className={cn("size-[18px] shrink-0", helpActive && "text-[var(--ocean-air-primary)]")} />');
        expect(sidebar).toContain("userAvatarFallback");
        expect(sidebar).not.toContain("workspaceUrl");
        expect(sidebar).not.toContain("window.location.host");
    });

    it("uses the existing workspace sidebar on the home page without the product header", async () => {
        const [homePage, sidebar, drawer] = await Promise.all([
            readFile(resolve(process.cwd(), "src/app/page.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/layout/app-sidebar.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/layout/mobile-nav-drawer.tsx"), "utf8"),
        ]);

        expect(homePage).toContain("<AppWorkspaceShell>");
        expect(homePage).toContain("<HomeWorkspace />");
        expect(homePage).not.toContain("<HomeHeader");
        expect(sidebar).toContain('href="/"');
        expect(drawer).toContain('href="/"');
        expect(sidebar).toContain('style={{ color: active ? "var(--ocean-air-text)" : "var(--ocean-air-text-muted)" }}');
        expect(drawer).toContain('style={{ color: active ? "var(--ocean-air-text)" : "var(--ocean-air-text-muted)" }}');
    });

    it("runs the home particle ocean outside React rendering and respects motion limits", async () => {
        const [shell, particleBackground, glassTheme, glassLens] = await Promise.all([
            readFile(resolve(process.cwd(), "src/components/layout/app-workspace-shell.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/layout/ocean-particle-background.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/app/styles/global-liquid-glass.css"), "utf8"),
            readFile(resolve(process.cwd(), "src/app/home/liquid-glass-lens.tsx"), "utf8"),
        ]);

        expect(shell).toContain("<OceanParticleBackground />");
        expect(particleBackground).toContain('matchMedia("(prefers-reduced-motion: reduce)")');
        expect(particleBackground).toContain('document.addEventListener("visibilitychange", syncMotion)');
        expect(particleBackground).toContain("window.requestAnimationFrame(animate)");
        expect(particleBackground).toContain("compact ? 92 : 196");
        expect(particleBackground).toContain("drawMovingCurrents");
        expect(particleBackground).toContain('data-ocean-particle-canvas="animated"');
        expect(glassTheme).toContain('url("/oceanway-workspace/particle-wave.webp")');
        expect(glassTheme).toContain(".dark .workspace-shell-home");
        expect(glassTheme).toContain('url("/oceanway-workspace/particle-wave-premium.webp")');
        expect(glassLens).toContain('from "simple-liquid-glass"');
        expect(glassLens).toContain('liquid="flow"');
        expect(glassLens).toContain('mobileFallback="css-only"');
        expect(glassLens).toContain('effectMode="auto"');
        expect(glassTheme).toContain("prefers-reduced-transparency: reduce");
        expect(glassTheme).toContain("[data-liquid-glass] > div:first-child");
    });

    it("opens Canvas and drama project details as full-screen workspaces only", () => {
        expect(isFullscreenWorkspacePath("/canvas/canvas-one")).toBe(true);
        expect(isFullscreenWorkspacePath("/canvas/canvas-one/history")).toBe(true);
        expect(isFullscreenWorkspacePath("/drama/drama-one")).toBe(true);
        expect(isFullscreenWorkspacePath("/drama/drama-one/episode")).toBe(true);
        expect(isFullscreenWorkspacePath("/canvas")).toBe(false);
        expect(isFullscreenWorkspacePath("/drama")).toBe(false);
    });
});
