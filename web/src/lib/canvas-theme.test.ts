import { describe, expect, it } from "vitest";

import { canvasThemes } from "./canvas-theme";

describe("canvas theme backgrounds", () => {
    it("uses a white light workspace and a dark workspace", () => {
        expect(canvasThemes.light.canvas.background).toBe("#ffffff");
        expect(canvasThemes.light.canvas.backdrop).toBe("#ffffff");
        expect(canvasThemes.dark.canvas.background).toBe("#061821");
        expect(canvasThemes.dark.canvas.backdrop).toBe("#061821");
    });

    it("uses Ocean Air surfaces and active accents", () => {
        expect(canvasThemes.light.node.fill).toBe("#eaf7fb");
        expect(canvasThemes.light.node.stroke).toBe("#cce4ec");
        expect(canvasThemes.light.toolbar.itemHover).toBe("#eaf7fb");
        expect(canvasThemes.light.node.activeStroke).toBe("#087ea4");
        expect(canvasThemes.dark.node.fill).toBe("#103440");
        expect(canvasThemes.dark.node.activeStroke).toBe("#4cc9f0");
    });
});
