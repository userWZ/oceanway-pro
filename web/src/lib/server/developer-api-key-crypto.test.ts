import { afterEach, describe, expect, it, vi } from "vitest";

import { decryptDeveloperApiKey, encryptDeveloperApiKey, getDeveloperApiKeyCryptoStatus, hashDeveloperApiKey } from "./developer-api-key-crypto";

describe("developer API Key crypto", () => {
    afterEach(() => vi.unstubAllEnvs());

    it("encrypts recoverably and hashes with an independent Pepper", () => {
        vi.stubEnv("OCEANWAY_API_KEY_ENCRYPTION_KEY", "ab".repeat(32));
        vi.stubEnv("OCEANWAY_API_KEY_HMAC_PEPPER", "pepper-".repeat(8));
        const secret = "ow_live_example-secret";
        const ciphertext = encryptDeveloperApiKey(secret);

        expect(ciphertext).toMatch(/^oceanway-api-key:v1:/);
        expect(ciphertext).not.toContain(secret);
        expect(decryptDeveloperApiKey(ciphertext)).toBe(secret);
        expect(hashDeveloperApiKey(secret)).toMatch(/^[a-f0-9]{64}$/);
        expect(getDeveloperApiKeyCryptoStatus()).toEqual({ encryptionReady: true, pepperReady: true });
    });

    it("rejects absent or placeholder security material", () => {
        vi.stubEnv("OCEANWAY_API_KEY_ENCRYPTION_KEY", "change-this-key");
        vi.stubEnv("OCEANWAY_API_KEY_HMAC_PEPPER", "test-pepper-that-must-not-be-used-in-production");

        expect(getDeveloperApiKeyCryptoStatus()).toEqual({ encryptionReady: false, pepperReady: false });
        expect(() => hashDeveloperApiKey("ow_live_value")).toThrow(/HMAC_PEPPER/);
    });
});
