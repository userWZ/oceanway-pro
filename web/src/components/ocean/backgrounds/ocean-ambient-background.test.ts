import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

import { observeOceanAmbientContextLoss } from "./ocean-ambient-background";

describe("OceanAmbientBackground context fallback", () => {
    it("prevents a lost context from retrying WebGL and keeps restoration on CSS fallback", () => {
        const canvas = new EventTarget();
        const fallback = vi.fn<(reason: "lost" | "restored") => void>();
        const stopObserving = observeOceanAmbientContextLoss(canvas, fallback);

        // A restoration event without a preceding loss is not a boot signal.
        canvas.dispatchEvent(new Event("webglcontextrestored"));
        expect(fallback).not.toHaveBeenCalled();

        const lost = new Event("webglcontextlost", { cancelable: true });
        expect(canvas.dispatchEvent(lost)).toBe(false);
        expect(lost.defaultPrevented).toBe(true);
        expect(fallback).toHaveBeenCalledTimes(1);
        expect(fallback).toHaveBeenLastCalledWith("lost");

        // Browsers can deliver duplicate loss/restoration notifications while
        // the GPU is recovering; neither may allocate a second renderer.
        canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
        canvas.dispatchEvent(new Event("webglcontextrestored"));
        canvas.dispatchEvent(new Event("webglcontextrestored"));
        expect(fallback).toHaveBeenCalledTimes(2);
        expect(fallback).toHaveBeenLastCalledWith("restored");

        stopObserving();
        canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
        expect(fallback).toHaveBeenCalledTimes(2);
    });

    it("integrates the fallback transition with renderer cleanup and preference guards", async () => {
        const [source, styles] = await Promise.all([
            readFile(resolve(process.cwd(), "src/components/ocean/backgrounds/ocean-ambient-background.tsx"), "utf8"),
            readFile(resolve(process.cwd(), "src/components/ocean/backgrounds/ocean-ambient-background.module.css"), "utf8"),
        ]);
        const fallbackTransition = source.slice(source.indexOf("const stopObservingContext"), source.indexOf("const themeObserver"));

        expect(source).toContain("observeOceanAmbientContextLoss(canvas");
        expect(source).toContain("canvas.hidden = true");
        expect(source).toContain('setRenderer(container, "css")');
        expect(source).toContain("cleanupRenderer(false)");
        expect(source).toContain('container.dataset.contextStatus = reason === "lost" ? "lost-fallback" : "restored-fallback"');
        expect(source).toContain("!contextLost");
        expect(source).toContain("!motionQuery.matches");
        expect(source).toContain("!transparencyQuery.matches");
        expect(source).toContain("!forcedColorsQuery.matches");
        expect(source).toContain("{ passive: false }");
        expect(source).toContain("window.cancelAnimationFrame(bootFrame)");
        expect(source).toContain("window.cancelAnimationFrame(frame)");
        expect(fallbackTransition).not.toContain("scheduleBoot()");
        expect(fallbackTransition).not.toContain("void boot()");
        expect(styles).toContain(".canvas[hidden]");
        expect(styles).toContain("display: none !important");
    });
});
