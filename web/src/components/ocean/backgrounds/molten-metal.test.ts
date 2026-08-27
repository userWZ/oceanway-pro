import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

import { observeMoltenMetalContextLoss } from "./molten-metal";

describe("MoltenMetal context fallback", () => {
    it("stays on the CSS fallback after a WebGL context loss", () => {
        const canvas = new EventTarget();
        const fallback = vi.fn<(reason: "lost" | "restored") => void>();
        const stopObserving = observeMoltenMetalContextLoss(canvas, fallback);

        canvas.dispatchEvent(new Event("webglcontextrestored"));
        expect(fallback).not.toHaveBeenCalled();

        const lost = new Event("webglcontextlost", { cancelable: true });
        expect(canvas.dispatchEvent(lost)).toBe(false);
        expect(lost.defaultPrevented).toBe(true);
        expect(fallback).toHaveBeenCalledTimes(1);
        expect(fallback).toHaveBeenLastCalledWith("lost");

        canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
        canvas.dispatchEvent(new Event("webglcontextrestored"));
        canvas.dispatchEvent(new Event("webglcontextrestored"));
        expect(fallback).toHaveBeenCalledTimes(2);
        expect(fallback).toHaveBeenLastCalledWith("restored");

        stopObserving();
        canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
        expect(fallback).toHaveBeenCalledTimes(2);
    });

    it("hides the failed canvas without allocating a replacement renderer", async () => {
        const [source, styles] = await Promise.all([readFile(resolve(process.cwd(), "src/components/ocean/backgrounds/molten-metal.tsx"), "utf8"), readFile(resolve(process.cwd(), "src/components/ocean/backgrounds/molten-metal.module.css"), "utf8")]);
        const fallbackTransition = source.slice(source.indexOf("const stopObservingContext"), source.indexOf('document.addEventListener("visibilitychange"'));

        expect(source).toContain("observeMoltenMetalContextLoss(canvas");
        expect(source).toContain("canvas.hidden = true");
        expect(source).toContain('container.dataset.contextStatus = "css-fallback"');
        expect(source).toContain('container.dataset.contextStatus = "webgl"');
        expect(source).toContain('reason === "lost" ? "lost-fallback" : "restored-fallback"');
        expect(source).toContain("!contextLost");
        expect(source).toContain("!forcedColorsQuery.matches");
        expect(source).toContain("{ passive: false }");
        expect(fallbackTransition).not.toContain("new Renderer");
        expect(fallbackTransition).not.toContain("tryStart()");
        expect(styles).toContain('[data-context-status="lost-fallback"]');
        expect(styles).toContain('[data-context-status="restored-fallback"]');
        expect(styles).toContain("canvas[hidden]");
        expect(styles).toContain("@media (forced-colors: active)");
    });
});
