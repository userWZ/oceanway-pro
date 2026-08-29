import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { isFullscreenWorkspacePath } from "./app-workspace-path";

describe("workspace sidebar", () => {
    it("starts expanded and keeps scrolling without a visible scrollbar", async () => {
        const [shell, sidebar, shellStyles, actions] = await Promise.all([
            readFile(resolve(process.cwd(), "src/components/layout/app-workspace-shell.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/layout/app-sidebar.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/layout/app-workspace-shell.module.css"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/layout/user-status-actions.tsx"), "utf8"),
        ]);

        expect(shell).toContain("const [sidebarExpanded, setSidebarExpanded] = useState(true)");
        expect(shell).toContain("OceanSpotlight");
        expect(shell).toContain("data-ocean-page-atmosphere");
        expect(shell).toContain("expanded={sidebarExpanded}");
        expect(sidebar).toContain('expanded ? "w-[248px]" : "w-[76px]"');
        expect(sidebar).toContain("hide-scrollbar min-h-0 flex-1 overflow-y-auto");
        expect(sidebar).not.toContain("thin-scrollbar min-h-0 flex-1 overflow-y-auto");
        expect(sidebar).toContain('<CircleHelp className={cn("size-[18px] shrink-0", helpActive && "text-[var(--ocean-air-primary)]")} />');
        expect(sidebar).toContain("userAvatarFallback");
        expect(sidebar).toContain("const publicUser = usePublicSessionStore");
        expect(sidebar).toContain("const user = storeUser || publicUser || null");
        expect(sidebar).toContain('data-sidebar-section="workspace"');
        expect(sidebar).toContain("data-sidebar-theme-toggle");
        expect(sidebar).toContain("data-ocean-account");
        expect(sidebar).toContain("data-auth-state={accountState}");
        expect(sidebar).toContain("登录 OceanWay");
        expect(sidebar).toContain("登录后继续创作");
        expect(sidebar).toContain("检查登录状态");
        expect(sidebar).toContain("data-service-state={serviceState}");
        expect(sidebar).toContain("服务状态待确认");
        expect(sidebar).not.toContain("OceanWay 团队");
        expect(sidebar).not.toContain("workspaceUrl");
        expect(sidebar).not.toContain("window.location.host");
        expect(shellStyles).toContain('[data-ocean-component="sidebar"]');
        expect(shellStyles).toContain("--ocean-glass-shadow-compact");
        expect(shellStyles).toContain("prefers-reduced-transparency");
        expect(shellStyles).toContain("background: transparent;");
        expect(shellStyles).toContain("border-bottom: 0;");
        expect(sidebar).toContain("onToggleExpanded");
        expect(sidebar).toContain("data-sidebar-toggle");
        expect(shellStyles).toContain("backdrop-filter: none;");
        expect(actions).toContain("const publicUser = usePublicSessionStore");
        expect(actions).toContain("const user = storeUser || initialUser || publicUser || null");
        expect(actions).toContain("ocean-account-menu-dropdown");
        expect(actions).toContain("ocean-user-points-popover");
        expect(actions).not.toContain("bg-[#66758e]");
        expect(actions).not.toContain("text-sky-");
    });

    it("uses the existing workspace sidebar on the home page without the product header", async () => {
        const [homePage, shell, sidebar, drawer] = await Promise.all([
            readFile(resolve(process.cwd(), "src/app/page.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/layout/app-workspace-shell.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/layout/app-sidebar.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/layout/mobile-nav-drawer.tsx"), "utf8"),
        ]);

        expect(homePage).toContain("<AppWorkspaceShell>");
        expect(homePage).toContain("<HomeWorkspace />");
        expect(homePage).not.toContain("<HomeHeader");
        expect(shell).not.toContain("<UserStatusActions");
        expect(shell).toContain('contentClassName="bg-transparent"');
        expect(sidebar).toContain('href="/"');
        expect(drawer).toContain('href="/"');
        expect(sidebar).toContain("OceanSidebarLink");
        expect(sidebar).toContain("renderLink");
        expect(drawer).toContain('style={{ color: active ? "var(--ocean-air-text)" : "var(--ocean-air-text-muted)" }}');
        expect(drawer).toContain("AnimatedThemeToggler");
        expect(drawer).toContain("useThemeStore");
        expect(drawer).toContain('data-mobile-theme-toggle="true"');
        expect(drawer).toContain("const publicUser = usePublicSessionStore");
        expect(drawer).toContain("const user = storeUser || publicUser || null");
        expect(drawer).toContain("data-ocean-account");
        expect(drawer).toContain("workspaceNavigationSections");
        expect(drawer).toContain("data-auth-state={accountState}");
        expect(drawer).not.toContain("navigationGroups.map");
    });

    it("runs the home ambient ocean outside React rendering and respects motion limits", async () => {
        const [shell, ambientBackground, moltenMetal, glassTheme, glassLens, glassSurface, workspaceShell, workspaceShellStyles] = await Promise.all([
            readFile(resolve(process.cwd(), "src/components/layout/app-workspace-shell.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/ocean/backgrounds/ocean-ambient-background.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/ocean/backgrounds/molten-metal.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/app/styles/global-liquid-glass.css"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/ocean/surfaces/ocean-glass-surface.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/ui/react-bits-glass-surface.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/ocean/layout/ocean-workspace-shell.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/ocean/layout/ocean-workspace-shell.module.css"), "utf8"),
        ]);

        expect(shell).toContain("<MoltenMetal");
        expect(shell).toContain('colorMode="frost"');
        expect(shell).toContain('className={cn(styles.oceanWorkspace, "workspace-shell-ocean", oceanAirWorkspace && "workspace-shell-home")}');
        expect(shell).not.toContain("<OceanAmbientBackground />");
        expect(shell).not.toContain("OceanLiquidGlassScene");
        expect(workspaceShell).toContain('data-ocean-background={background ? "continuous" : "fallback"}');
        expect(workspaceShellStyles).toContain('.root[data-ocean-background="continuous"]');
        expect(shell).toContain("radius={560}");
        expect(shell).toContain("intensity={0.12}");
        expect(ambientBackground).toContain("window.matchMedia(query)");
        expect(ambientBackground).toContain('getPreference("(prefers-reduced-motion: reduce)")');
        expect(ambientBackground).toContain('document.addEventListener("visibilitychange", syncRunning)');
        expect(ambientBackground).toContain("window.requestAnimationFrame(render)");
        expect(ambientBackground).toContain("WEBGL_lose_context");
        expect(ambientBackground).toContain('import("ogl")');
        expect(moltenMetal).toContain('from "ogl"');
        expect(moltenMetal).toContain("MoltenMetal");
        expect(glassTheme).not.toContain('url("/oceanway-workspace/particle-wave.webp")');
        expect(glassTheme).toContain(".dark .workspace-shell-home");
        expect(glassTheme).not.toContain('url("/oceanway-workspace/particle-wave-premium.webp")');
        expect(glassLens).toContain("ocean-glass-surface");
        expect(glassLens).toContain("surfaceId");
        expect(glassTheme).not.toContain("ocean-liquid-glass-overlay");
        expect(glassTheme).not.toContain('data-ocean-glass-runtime="webgl"');
        expect(glassTheme).toContain("prefers-reduced-transparency: reduce");
        expect(glassTheme).toContain("corner-shape: round");
        expect(glassTheme).not.toContain("corner-shape: squircle");
        expect(glassSurface).toContain("data-react-bits-glass-surface");
        expect(glassSurface).toContain("requestAnimationFrame");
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
