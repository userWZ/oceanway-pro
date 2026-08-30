import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const appRoot = resolve(process.cwd(), "src");

type UserPageContract = {
    name: string;
    files: string[];
    markers: string[];
};

const userPageContracts: UserPageContract[] = [
    { name: "assets", files: ["app/(user)/assets/page.tsx"], markers: ['data-ocean-page="assets"', "OceanGlassCard", "OceanReveal"] },
    { name: "billing checkout", files: ["app/(user)/billing/checkout/page.tsx", "app/(user)/billing/checkout/checkout-client.tsx"], markers: ['data-ocean-page="billing-checkout"', "OceanGlassCard", "OceanLoadingShell"] },
    { name: "billing result", files: ["app/(user)/billing/cancel/page.tsx", "app/(user)/billing/success/page.tsx", "app/(user)/billing/billing-result-page.tsx"], markers: ['data-ocean-page="billing-result"', "OceanGlassCard", "OceanStatusCluster"] },
    { name: "canvas list", files: ["app/(user)/canvas/page.tsx"], markers: ['data-ocean-page="canvas-list"', "OceanGlassCard", "OceanReveal"] },
    { name: "canvas editor", files: ["app/(user)/canvas/[id]/page.tsx", "app/(user)/canvas/[id]/canvas-client-page.tsx"], markers: ['data-ocean-page="canvas-editor"', "OceanSpotlight", "CanvasSurface"] },
    { name: "community", files: ["app/(user)/community/page.tsx"], markers: ['data-ocean-page="community"', "OceanGlassCard", "OceanReveal"] },
    { name: "home Agent", files: ["app/home/home-agent-workspace.tsx", "app/(user)/create/components/creative-composer.tsx"], markers: ['data-ocean-page="home-agent"', "OceanGlassCard", "OceanGlassSurface"] },
    { name: "drama list", files: ["app/(user)/drama/page.tsx"], markers: ['data-ocean-page="drama-list"', "OceanContentCard", "OceanReveal"] },
    { name: "drama editor", files: ["app/(user)/drama/[id]/page.tsx", "app/(user)/drama/[id]/drama-agent-panel.tsx"], markers: ['data-ocean-page="drama-editor"', "OceanSpotlight", "OceanGlassCard", 'data-ocean-pattern="agent-composer"'] },
    { name: "help", files: ["app/(user)/help/page.tsx"], markers: ['data-ocean-page="help"', "OceanGlassCard", "OceanUtilityControl"] },
    { name: "keys", files: ["app/(user)/keys/page.tsx"], markers: ['data-ocean-page="keys"', "OceanGlassCard", "OceanDialog"] },
    { name: "profile", files: ["app/(user)/profile/page.tsx"], markers: ['data-ocean-page="profile"', "OceanGlassCard", "OceanStatusCluster"] },
    { name: "me", files: ["app/(user)/me/page.tsx"], markers: ['data-ocean-page="me"', "OceanGlassCard", "OceanReveal"] },
    { name: "models", files: ["app/(user)/models/page.tsx"], markers: ["OceanGlassSurface", "OceanFilterBar", "OceanReveal"] },
    { name: "my prompts", files: ["app/(user)/my-prompts/page.tsx", "components/my-prompts/my-prompts-page.tsx"], markers: ['data-ocean-page="my-prompts"', "OceanGlassCard", "OceanDialog"] },
    { name: "prompts", files: ["app/(user)/prompts/page.tsx"], markers: ['data-ocean-page="prompts"', "OceanGlassCard", "OceanFilterBar"] },
    { name: "usage list", files: ["app/(user)/usage/page.tsx"], markers: ['data-ocean-page="usage"', "OceanGlassSurface", "OceanFilterBar"] },
    { name: "usage detail", files: ["app/(user)/usage/[requestId]/page.tsx"], markers: ["OceanGlassCard", "OceanStatusCluster", "OceanReveal"] },
    { name: "works", files: ["app/(user)/works/page.tsx"], markers: ['data-ocean-page="works"', "OceanContentCard", "OceanReveal"] },
    { name: "billing alias", files: ["app/(user)/billing/page.tsx"], markers: ["redirect(", "profile?section=billing"] },
    { name: "image alias", files: ["app/(user)/image/page.tsx"], markers: ['redirect("/")'] },
    { name: "video alias", files: ["app/(user)/video/page.tsx"], markers: ['redirect("/")'] },
];

async function readContract(contract: UserPageContract) {
    return (await Promise.all(contract.files.map((file) => readFile(resolve(appRoot, file), "utf8")))).join("\n");
}

describe("user page component-lab coverage", () => {
    it("keeps every non-admin user route on an Ocean component contract", async () => {
        const shell = await readFile(resolve(appRoot, "components/layout/app-workspace-shell.tsx"), "utf8");

        expect(shell).toContain("OceanSpotlight");
        expect(shell).toContain("data-ocean-page-atmosphere");

        for (const contract of userPageContracts) {
            const source = await readContract(contract);
            for (const marker of contract.markers) {
                expect(source, `${contract.name} should retain ${marker}`).toContain(marker);
            }
        }
    });
});
