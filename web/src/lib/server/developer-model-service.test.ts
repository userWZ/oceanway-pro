import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getAuthSettings: vi.fn(), resolveLogicalModel: vi.fn(), resolveConfiguredModelPointCost: vi.fn() }));

vi.mock("@/lib/auth/store", () => ({ getAuthSettings: mocks.getAuthSettings }));
vi.mock("@/lib/server/logical-model-router", () => ({ resolveLogicalModel: mocks.resolveLogicalModel }));
vi.mock("@/lib/model-point-cost", () => ({ resolveConfiguredModelPointCost: mocks.resolveConfiguredModelPointCost }));

import { listDeveloperModels } from "./developer-model-service";

describe("listDeveloperModels", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.resolveConfiguredModelPointCost.mockReturnValue(2.5);
        mocks.getAuthSettings.mockResolvedValue({
            logicalModels: [
                { id: "writer", name: "写作模型", capability: "text", enabled: true, bindings: [] },
                { id: "image-pro", name: "图片模型", capability: "image", enabled: true, bindings: [] },
                { id: "disabled", name: "停用模型", capability: "video", enabled: false, bindings: [] },
            ],
            systemChannels: [],
            modelPointCosts: { writer: 2.5 },
        });
        mocks.resolveLogicalModel.mockImplementation((_settings: unknown, _capability: string, id: string) => {
            if (id === "disabled") return null;
            return { capabilityProfile: id === "image-pro" ? { supportsReferenceImage: true, aspectRatios: ["1:1", "16:9"] } : undefined };
        });
    });

    it("publishes only configured local models without channel details", async () => {
        const result = await listDeveloperModels({ limit: 24, offset: 0 });

        expect(result.page).toEqual({ limit: 24, offset: 0, total: 2 });
        expect(result.data).toEqual([
            expect.objectContaining({ id: "writer", provider_family: "OceanWay", capabilities: ["chat", "responses"], points_per_request: "2.5" }),
            expect.objectContaining({ id: "image-pro", provider_family: "OceanWay", capabilities: ["image_generation", "image_edit"] }),
        ]);
        expect(JSON.stringify(result)).not.toContain("channel");
        expect(JSON.stringify(result)).not.toContain("upstream");
    });

    it("filters and paginates the public catalog", async () => {
        const result = await listDeveloperModels({ capability: "image_edit", limit: 1, offset: 0 });

        expect(result.page.total).toBe(1);
        expect(result.data.map((model) => model.id)).toEqual(["image-pro"]);
    });
});
