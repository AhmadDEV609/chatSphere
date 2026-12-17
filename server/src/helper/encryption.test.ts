import "dotenv/config";
import { encryptText, decryptText } from "./encryption.js";

const originalMessage = "Hello, secure chat!";

// Test 1: Encryption and decryption
const encrypted = encryptText(originalMessage);
const decrypted = decryptText(encrypted);

console.log("Test 1:", decrypted === originalMessage ? "PASSED" : "FAILED");

// Test 2: Random IV
const encryptedAgain = encryptText(originalMessage);

console.log("Test 2:", encrypted !== encryptedAgain ? "PASSED" : "FAILED");

// Test 3: Encrypted format
console.log("Test 3:", encrypted.split(":").length === 4 ? "PASSED" : "FAILED");

// Test 4: Tampering detection
try {
    const parts = encrypted.split(":");
    parts[3] = "00" + parts[3].slice(2);

    decryptText(parts.join(":"));

    console.log("Test 4: FAILED");
} catch {
    console.log("Test 4: PASSED");
}
