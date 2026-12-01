const crypto = require("node:crypto");

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;
const PREFIX = "enc:v1:";

let cachedKey = null;

function getEncryptionKey() {
  if (cachedKey) return cachedKey;

  const secret = process.env.NOTES_ENCRYPTION_KEY;
  if (!secret || secret.length < 32) {
    throw new Error(
      "FATAL: NOTES_ENCRYPTION_KEY must be set and at least 32 characters long."
    );
  }

  cachedKey = Buffer.from(
    crypto.hkdfSync(
      "sha256",
      Buffer.from(secret, "utf8"),
      Buffer.from("rexer-notes-encryption-salt", "utf8"),
      Buffer.from("notes-aes-256-gcm-v1", "utf8"),
      32
    )
  );
  return cachedKey;
}

function validateEncryptionConfig() {
  getEncryptionKey();
}

function encryptText(plainText) {
  if (typeof plainText !== "string" || plainText.length === 0) return plainText;
  if (plainText.startsWith(PREFIX)) return plainText;

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });

  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `${PREFIX}${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

function decryptText(cipherPayload) {
  if (typeof cipherPayload !== "string" || !cipherPayload.startsWith(PREFIX)) {
    return cipherPayload;
  }

  const parts = cipherPayload.slice(PREFIX.length).split(":");
  if (parts.length !== 3) {
    throw new Error("Malformed encrypted note payload.");
  }

  const [ivB64, tagB64, dataB64] = parts;
  const iv = Buffer.from(ivB64, "base64");
  const authTag = Buffer.from(tagB64, "base64");
  const encrypted = Buffer.from(dataB64, "base64");

  if (iv.length !== IV_LENGTH || authTag.length !== AUTH_TAG_LENGTH) {
    throw new Error("Invalid encrypted note metadata.");
  }

  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

function encryptTags(tags = []) {
  return Array.isArray(tags) ? tags.map((tag) => encryptText(tag)) : [];
}

function decryptNote(noteDoc) {
  if (!noteDoc) return noteDoc;
  const obj =
    typeof noteDoc.toObject === "function" ? noteDoc.toObject() : { ...noteDoc };
  return {
    ...obj,
    title: decryptText(obj.title),
    content: decryptText(obj.content),
    tags: Array.isArray(obj.tags) ? obj.tags.map((tag) => decryptText(tag)) : [],
  };
}

module.exports = {
  validateEncryptionConfig,
  encryptText,
  decryptText,
  encryptTags,
  decryptNote,
};