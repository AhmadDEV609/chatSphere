
import crypto from "crypto";

// Old key: purane encrypted messages decrypt karne ke liye
const legacyRawKey = process.env.MESSAGE_ENCRYPTION_KEY;

// Old implementation used SHA-256 on this key
const LEGACY_KEY = legacyRawKey
    ? crypto.createHash("sha256").update(legacyRawKey).digest()
    : null;

// New encryption keys (exactly 32 bytes each)
function loadKey(envName: string): Buffer | null {
    const value = process.env[envName];

    if (!value) return null;

    const key = Buffer.from(value, "base64");

    if (
        key.length !== 32 ||
        key.toString("base64") !== value
    ) {
        throw new Error(`${envName} must be a valid 32-byte Base64 key`);
    }

    return key;
}

const KEYS: Record<number, Buffer> = {};

const keyV1 = loadKey("MESSAGE_ENCRYPTION_KEY_V1");
const keyV2 = loadKey("MESSAGE_ENCRYPTION_KEY_V2");

if (keyV1) KEYS[1] = keyV1;
if (keyV2) KEYS[2] = keyV2;

const ACTIVE_VERSION = Number(
    process.env.ACTIVE_MESSAGE_ENCRYPTION_KEY_VERSION || "1"
);

if (!KEYS[ACTIVE_VERSION]) {
    throw new Error("Active encryption key is missing");
}

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

export function encryptText(plainText: string): string {
    if (typeof plainText !== "string") {
        throw new Error("Message must be a string");
    }

    const key = KEYS[ACTIVE_VERSION];

    const iv = crypto.randomBytes(IV_LENGTH);

    const cipher = crypto.createCipheriv(
        ALGORITHM,
        key,
        iv
    );

    const encrypted = Buffer.concat([
        cipher.update(plainText, "utf8"),
        cipher.final(),
    ]);

    const authTag = cipher.getAuthTag();

    // Format: version:iv:authTag:cipherText

    return [
        `v${ACTIVE_VERSION}`,
        iv.toString("hex"),
        authTag.toString("hex"),
        encrypted.toString("hex"),
    ].join(":");
}

export function decryptText(payload: string): string {
    if (typeof payload !== "string") {
        throw new Error("Invalid encrypted message");
    }

    const parts = payload.split(":");

    let key: Buffer;
    let ivHex: string;
    let tagHex: string;
    let cipherHex: string;

    if (parts.length === 3) {
        // Backward compatibility with old messages

        if (!LEGACY_KEY) {
            throw new Error("Legacy encryption key is missing");
        }

        key = LEGACY_KEY;

        [ivHex, tagHex, cipherHex] = parts;

    } else if (parts.length === 4) {
        // New versioned encrypted messages

        const [version, iv, tag, encrypted] = parts;

        if (!/^v[1-9]\d*$/.test(version)) {
            throw new Error("Invalid encryption version");
        }

        const versionNumber = Number(version.slice(1));

        key = KEYS[versionNumber];

        if (!key) {
            throw new Error("Encryption key version not available");
        }

        ivHex = iv;
        tagHex = tag;
        cipherHex = encrypted;

    } else {
        throw new Error("Invalid encrypted message format");
    }

    // Validate hexadecimal values

    const isHex = (value: string) =>
        typeof value === "string" &&
        value.length % 2 === 0 &&
        /^[0-9a-f]*$/i.test(value);

    if (
        !isHex(ivHex) ||
        !isHex(tagHex) ||
        !isHex(cipherHex)
    ) {
        throw new Error("Invalid encrypted message data");
    }

    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(tagHex, "hex");
    const encryptedBuffer = Buffer.from(cipherHex, "hex");

    if (
        iv.length !== IV_LENGTH ||
        authTag.length !== TAG_LENGTH
    ) {
        throw new Error("Invalid IV or authentication tag");
    }

    const decipher = crypto.createDecipheriv(
        ALGORITHM,
        key,
        iv
    );

    decipher.setAuthTag(authTag);

    // If message was modified, final() will throw an error

    const decrypted = Buffer.concat([
        decipher.update(encryptedBuffer),
        decipher.final(),
    ]);

    return decrypted.toString("utf8");
}
