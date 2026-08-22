import { describe, expect, it } from "vitest";

import { oceanAirPalette } from "./ocean-air-theme";

describe("Ocean Air palette", () => {
    it("keeps light and dark themes in the same ocean and air color family", () => {
        expect(oceanAirPalette.light.primary).toBe("#087ea4");
        expect(oceanAirPalette.light.seafoam).toBe("#2dd4bf");
        expect(oceanAirPalette.dark.primary).toBe("#4cc9f0");
        expect(oceanAirPalette.dark.background).toBe("#061821");
    });
});
