import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";

const ENCRYPTED_SECRET_PREFIX = "oceanway-api-key:v1:";
const AES_KEY_BYTES = 32;
const IV_BYTES = 12;

export function encryptDeveloperApiKey(secret: string) {
    const key = encryptionKey();
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    const encrypted = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
    return `${ENCRYPTED_SECRET_PREFIX}${iv.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptDeveloperApiKey(ciphertext: string) {
    const key = encryptionKey();
    if (!ciphertext.startsWith(ENCRYPTED_SECRET_PREFIX)) throw new Error("API Key 密文格式无效");
    try {
        const [ivText, tagText, encryptedText] = ciphertext.slice(ENCRYPTED_SECRET_PREFIX.length).split(".");
        if (!ivText || !tagText || !encryptedText) throw new Error("invalid ciphertext");
        const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivText, "base64url"));
        decipher.setAuthTag(Buffer.from(tagText, "base64url"));
        return Buffer.concat([decipher.update(Buffer.from(encryptedText, "base64url")), decipher.final()]).toString("utf8");
    } catch {
        throw new Error("API Key 解密失败，请检查 OceanWay Key 加密密钥");
    }
}

export function hashDeveloperApiKey(secret: string) {
    const pepper = process.env.OCEANWAY_API_KEY_HMAC_PEPPER?.trim() || "";
    if (Buffer.byteLength(pepper, "utf8") < 32 || isPlaceholder(pepper)) throw new Error("OCEANWAY_API_KEY_HMAC_PEPPER 未配置或长度不足 32 字节");
    return createHmac("sha256", pepper).update(secret, "utf8").digest("hex");
}

export function getDeveloperApiKeyCryptoStatus() {
    const encryption = process.env.OCEANWAY_API_KEY_ENCRYPTION_KEY?.trim() || "";
    const pepper = process.env.OCEANWAY_API_KEY_HMAC_PEPPER?.trim() || "";
    return {
        encryptionReady: Boolean(parseEncryptionKey(encryption)) && !isPlaceholder(encryption),
        pepperReady: Buffer.byteLength(pepper, "utf8") >= 32 && !isPlaceholder(pepper),
    };
}

function encryptionKey() {
    const raw = process.env.OCEANWAY_API_KEY_ENCRYPTION_KEY?.trim() || "";
    const key = !isPlaceholder(raw) ? parseEncryptionKey(raw) : null;
    if (!key) throw new Error("OCEANWAY_API_KEY_ENCRYPTION_KEY 未配置或格式无效");
    return key;
}

function parseEncryptionKey(raw: string) {
    if (/^[a-f0-9]{64}$/i.test(raw)) return Buffer.from(raw, "hex");
    if (!/^[A-Za-z0-9+/]{43}=$/.test(raw)) return null;
    const decoded = Buffer.from(raw, "base64");
    return decoded.length === AES_KEY_BYTES ? decoded : null;
}

function isPlaceholder(raw: string) {
    return /^(?:change-this|replace-with|your-|example-|test-)/i.test(raw);
}
