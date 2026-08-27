import { describe, expect, it } from "vitest";

import { oceanAirPalette } from "./ocean-air-theme";

describe("Ocean Air palette", () => {
    it("keeps light and dark themes in the same ocean and air color family", () => {
        expect(oceanAirPalette.light.primary).toBe("#2f7fd3");
        expect(oceanAirPalette.light.seafoam).toBe("#5ac8fa");
        expect(oceanAirPalette.dark.primary).toBe("#0a84ff");
        expect(oceanAirPalette.dark.background).toBe("#11161d");
    });
});
