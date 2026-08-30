export const DEVELOPER_API_KEY_ID_HEADER = "x-oceanway-developer-api-key-id";

export function developerApiKeyId(headers: Headers) {
    const value = headers.get(DEVELOPER_API_KEY_ID_HEADER)?.trim() || "";
    return /^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/.test(value) ? value : "";
}
