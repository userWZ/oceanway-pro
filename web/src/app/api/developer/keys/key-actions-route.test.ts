import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getCurrentUser: vi.fn(), reveal: vi.fn(), revoke: vi.fn() }));

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/lib/server/developer-api-key-service", () => ({
    DeveloperApiKeyServiceError: class DeveloperApiKeyServiceError extends Error {},
    revealDeveloperApiKeyForUser: mocks.reveal,
    revokeDeveloperApiKeyForUser: mocks.revoke,
}));

import { DELETE } from "./[keyId]/route";
import { POST } from "./[keyId]/secret/route";

describe("developer API Key action routes", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.getCurrentUser.mockResolvedValue({ id: "user-one" });
        mocks.reveal.mockResolvedValue({ key_id: "key-one", secret: "ow_live_secret" });
        mocks.revoke.mockResolvedValue(undefined);
    });

    it("returns a non-cacheable Secret only after an explicit reveal", async () => {
        const response = await POST(new Request("https://oceanway.tech/api/developer/keys/key-one/secret", { method: "POST" }), { params: Promise.resolve({ keyId: "key-one" }) });

        expect(response.status).toBe(200);
        expect(response.headers.get("cache-control")).toBe("private, no-store");
        expect(response.headers.get("pragma")).toBe("no-cache");
        expect(mocks.reveal).toHaveBeenCalledWith("user-one", "key-one");
    });

    it("revokes without returning the Secret or a response body", async () => {
        const response = await DELETE(new Request("https://oceanway.tech/api/developer/keys/key-one", { method: "DELETE" }), { params: Promise.resolve({ keyId: "key-one" }) });

        expect(response.status).toBe(204);
        expect(await response.text()).toBe("");
        expect(mocks.revoke).toHaveBeenCalledWith("user-one", "key-one");
    });
});
