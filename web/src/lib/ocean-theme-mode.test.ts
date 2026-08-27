import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { oceanAirPalette } from "./ocean-air-theme";

const semanticColorKeys = [
    "background",
    "surface",
    "surfaceSoft",
    "surfaceStrong",
    "text",
    "textMuted",
    "textQuiet",
    "border",
    "borderStrong",
    "primary",
    "primaryHover",
    "actionFill",
    "actionHover",
    "sky",
    "seafoam",
    "success",
    "successText",
    "warning",
    "warningText",
    "danger",
    "dangerText",
    "onPrimary",
    "focus",
    "spotlight",
    "shadowSoft",
    "deep",
] as const;

describe("Ocean Air theme modes", () => {
    it("keeps the same semantic contract in light and dark mode", () => {
        for (const mode of [oceanAirPalette.light, oceanAirPalette.dark]) {
            for (const key of semanticColorKeys) {
                expect(mode[key], `${key} must be defined for both theme modes`).toEqual(expect.any(String));
            }
        }
    });

    it("defines the dark mode at the CSS boundary instead of duplicating component colors", async () => {
        const stylesheet = await readFile(resolve(process.cwd(), "src/app/styles/global-ocean-air-theme.css"), "utf8");

        expect(stylesheet).toContain("color-scheme: light");
        expect(stylesheet).toContain("color-scheme: dark");
        expect(stylesheet).toContain(".dark {");
        expect(stylesheet).toContain("--ocean-air-action-fill");
        expect(stylesheet).toContain("--ocean-air-danger-text");
        expect(stylesheet).toContain("--ocean-glass-sheen");
    });
});
