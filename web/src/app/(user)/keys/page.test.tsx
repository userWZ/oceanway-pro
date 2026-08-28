import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");

describe("keys page Ocean Foundation contract", () => {
    it("keeps the typed Key boundary and ephemeral Secret handling", () => {
        expect(source).toContain("listRetailKeys");
        expect(source).toContain("createRetailKey");
        expect(source).toContain("revealRetailKey");
        expect(source).toContain("deleteRetailKey");
        expect(source).toContain("const { secret: createdSecret, ...metadata } = created");
        expect(source).toContain("setSecret({ ...metadata, secret: createdSecret })");
        expect(source).toContain("setRevealed(null)");
        expect(source).not.toContain("window.confirm");
    });

    it("uses shared Ocean surfaces and separates page/action/form states", () => {
        expect(source).toContain("OceanGlassCard");
        expect(source).toContain("OceanDialog");
        expect(source).toContain("OceanReveal");
        expect(source).toContain("OceanStatusCluster");
        expect(source).toContain("listError");
        expect(source).toContain("actionError");
        expect(source).toContain("formError");
        expect(source).toContain("删除并立即失效");
        expect(source).toContain("历史用量和审计记录仍会保留");
    });

    it("keeps mobile and accessibility contracts explicit", () => {
        expect(source).toContain("min-w-0");
        expect(source).toContain("flex-wrap");
        expect(source).toContain('aria-busy="true"');
        expect(source).toContain('role="alert"');
        expect(source).toContain("隐藏 Secret");
        expect(source).toContain('aria-invalid={nameError ? "true" : undefined}');
    });
});
