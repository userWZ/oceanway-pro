import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CanvasLoadingShell } from "./canvas-page-elements";

describe("Canvas loading geometry", () => {
    it("uses one final-geometry loading shell instead of the legacy placeholder blocks", () => {
        const markup = renderToStaticMarkup(<CanvasLoadingShell />);

        expect(markup).toContain('data-ocean-component="loading-shell"');
        expect(markup).toContain('data-canvas-loading-shell="final-geometry"');
        expect(markup).toContain('aria-label="正在打开画布"');
        expect(markup.match(/data-canvas-loading-region=/g)).toHaveLength(5);
        expect(markup).toContain('data-canvas-loading-region="topbar"');
        expect(markup).toContain('data-canvas-loading-region="status"');
        expect(markup).toContain('data-canvas-loading-region="toolbar"');
        expect(markup).toContain('data-canvas-loading-region="zoom"');
        expect(markup).not.toContain("CanvasRefreshShell");
    });
});
