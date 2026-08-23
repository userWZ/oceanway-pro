import { describe, expect, it } from "vitest";

import { canvasThemes } from "./canvas-theme";

describe("canvas theme backgrounds", () => {
    it("uses a white light workspace and a dark workspace", () => {
        expect(canvasThemes.light.canvas.background).toBe("#f5f5f7");
        expect(canvasThemes.light.canvas.backdrop).toBe("#f5f5f7");
        expect(canvasThemes.dark.canvas.background).toBe("#121317");
        expect(canvasThemes.dark.canvas.backdrop).toBe("#121317");
    });

    it("uses Ocean Air surfaces and active accents", () => {
        expect(canvasThemes.light.node.fill).toBe("#f0f3f8");
        expect(canvasThemes.light.node.stroke).toBe("rgba(29,29,31,.10)");
        expect(canvasThemes.light.toolbar.itemHover).toBe("#f0f3f8");
        expect(canvasThemes.light.node.activeStroke).toBe("#007aff");
        expect(canvasThemes.dark.node.fill).toBe("#24262b");
        expect(canvasThemes.dark.node.activeStroke).toBe("#0a84ff");
    });
});
