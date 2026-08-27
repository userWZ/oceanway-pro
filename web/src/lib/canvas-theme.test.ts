import { describe, expect, it } from "vitest";

import { canvasThemes } from "./canvas-theme";

describe("canvas theme backgrounds", () => {
    it("uses a white light workspace and a dark workspace", () => {
        expect(canvasThemes.light.canvas.background).toBe("#f3f6fa");
        expect(canvasThemes.light.canvas.backdrop).toBe("#f3f6fa");
        expect(canvasThemes.dark.canvas.background).toBe("#11161d");
        expect(canvasThemes.dark.canvas.backdrop).toBe("#11161d");
    });

    it("uses Ocean Air surfaces and active accents", () => {
        expect(canvasThemes.light.node.fill).toBe("#eaf0f6");
        expect(canvasThemes.light.node.stroke).toBe("rgba(46,61,78,.14)");
        expect(canvasThemes.light.toolbar.itemHover).toBe("#eaf0f6");
        expect(canvasThemes.light.node.activeStroke).toBe("#2f7fd3");
        expect(canvasThemes.dark.node.fill).toBe("#242d37");
        expect(canvasThemes.dark.node.activeStroke).toBe("#0a84ff");
    });
});
