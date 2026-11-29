const {
  createHmac,
  randomBytes,
  scrypt: scryptCallback,
  timingSafeEqual,
} = require("crypto");
const { promisify } = require("util");

const scrypt = promisify(scryptCallback);
const SESSION_SECONDS = 7 * 24 * 60 * 60;

const encode = (value) => Buffer.from(value).toString("base64url");
const decodeJson = (value) => JSON.parse(Buffer.from(value, "base64url").toString("utf8"));

const getSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be set to at least 32 characters.");
  }
  return secret;
};

const hashPassword = async (password) => {
  const salt = randomBytes(16);
  const derivedKey = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("base64url")}$${derivedKey.toString("base64url")}`;
};

const verifyPassword = async (password, passwordHash) => {
  const [algorithm, saltValue, keyValue] = passwordHash.split("$");
  if (algorithm !== "scrypt" || !saltValue || !keyValue) return false;

  const salt = Buffer.from(saltValue, "base64url");
  const storedKey = Buffer.from(keyValue, "base64url");
  const derivedKey = await scrypt(password, salt, storedKey.length);
  return storedKey.length === derivedKey.length && timingSafeEqual(storedKey, derivedKey);
};

const signSession = (userId) => {
  const secret = getSecret();
  const now = Math.floor(Date.now() / 1000);
  const header = encode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = encode(JSON.stringify({ sub: String(userId), iat: now, exp: now + SESSION_SECONDS }));
  const unsignedToken = `${header}.${payload}`;
  const signature = createHmac("sha256", secret).update(unsignedToken).digest("base64url");
  return `${unsignedToken}.${signature}`;
};

const verifySession = (token) => {
  try {
    const secret = getSecret();
    if (typeof token !== "string") return null;

    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [encodedHeader, encodedPayload, signature] = parts;
    const header = decodeJson(encodedHeader);
    const payload = decodeJson(encodedPayload);
    if (
      header.alg !== "HS256" ||
      typeof payload.sub !== "string" ||
      !Number.isFinite(payload.exp) ||
      payload.exp <= Date.now() / 1000
    ) {
      return null;
    }

    const unsignedToken = `${encodedHeader}.${encodedPayload}`;
    const expected = createHmac("sha256", secret).update(unsignedToken).digest();
    const actual = Buffer.from(signature, "base64url");
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    return payload;
  } catch (error) {
    return null;
  }
};

module.exports = { getSecret, hashPassword, signSession, verifyPassword, verifySession };
