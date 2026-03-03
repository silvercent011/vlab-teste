import { getCookie, HTTPError, type H3Event } from "nitro/h3";
import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

const JWT_SECRET = process.env.JWT_SECRET ?? "vlab-dev-secret-change-in-prod";
const JWT_EXPIRY_SECONDS = 8 * 60 * 60;

interface JwtPayload {
  sub: string;
  email: string;
  name: string;
  iat: number;
  exp: number;
}

function base64url(input: string | Buffer): string {
  const str = typeof input === "string" ? Buffer.from(input) : input;
  return str.toString("base64url");
}

function base64urlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf-8");
}

export function signJwt(payload: Omit<JwtPayload, "iat" | "exp">): string {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: JwtPayload = {
    ...payload,
    iat: now,
    exp: now + JWT_EXPIRY_SECONDS,
  };

  const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = base64url(JSON.stringify(fullPayload));
  const signature = createHmac("sha256", JWT_SECRET)
    .update(`${header}.${body}`)
    .digest("base64url");

  return `${header}.${body}.${signature}`;
}

export function verifyJwt(token: string): JwtPayload {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Invalid token format");

  const header = parts[0]!;
  const body = parts[1]!;
  const signature = parts[2]!;
  const expected = createHmac("sha256", JWT_SECRET)
    .update(`${header}.${body}`)
    .digest("base64url");

  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    throw new Error("Invalid token signature");
  }

  const payload: JwtPayload = JSON.parse(base64urlDecode(body));

  const now = Math.floor(Date.now() / 1000);
  if (payload.exp < now) {
    throw new Error("Token expired");
  }

  return payload;
}

const SCRYPT_KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, SCRYPT_KEYLEN).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const idx = stored.indexOf(":");
  const salt = stored.slice(0, idx);
  const hash = stored.slice(idx + 1);
  const derived = scryptSync(password, salt, SCRYPT_KEYLEN).toString("hex");
  return timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(derived, "hex"));
}

export function requireAuth(event: H3Event): JwtPayload {
  const token = getCookie(event, "token");
  if (!token) {
    throw new HTTPError({ statusCode: 401, message: "Não autenticado" });
  }
  try {
    return verifyJwt(token);
  } catch {
    throw new HTTPError({
      statusCode: 401,
      message: "Token inválido ou expirado",
    });
  }
}
