import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const aliases = [
    ["users", "users"],
    ["catalog", "products"],
    ["orders", "orders"],
    ["operations", "generationOperations"],
    ["settings", "settings"],
] as const;

describe("admin compatibility routes", () => {
    it.each(aliases)("maps /admin/%s to the existing %s section", async (route, section) => {
        const page = await readFile(resolve(process.cwd(), `src/app/admin/${route}/page.tsx`), "utf8");

        expect(page).toContain(`redirect(\"/admin?section=${section}\")`);
        expect(page).not.toContain('"use client"');
        expect(page).not.toContain("AdminDashboard");
    });
});
