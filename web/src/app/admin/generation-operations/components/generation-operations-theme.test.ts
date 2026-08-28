import { describe, expect, it } from "vitest";

import { generationOperationStatusTagClass, generationOperationThemeClasses } from "./generation-operations-theme";

describe("generation operations theme", () => {
    it("uses scoped Ocean classes instead of palette-specific utility colors", () => {
        for (const className of Object.values(generationOperationThemeClasses)) {
            expect(className).toContain("generation-operation-");
            expect(className).not.toMatch(/(?:stone|zinc|sky|blue|amber|red|emerald|rose|violet|cyan)/i);
        }
        expect(generationOperationThemeClasses.selectedAction).toContain("generation-operation-action-selected");
        expect(generationOperationThemeClasses.reviewPanel).toContain("generation-operation-review-panel");
        expect(generationOperationStatusTagClass("running")).toContain("generation-operation-tag-running");
        expect(generationOperationStatusTagClass("success")).toContain("generation-operation-tag-success");
        expect(generationOperationStatusTagClass("error")).toContain("generation-operation-tag-error");
        expect(generationOperationStatusTagClass("cancelled")).toBe(generationOperationThemeClasses.neutralTag);
    });
});
