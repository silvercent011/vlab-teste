import { defineHandler, HTTPError, readBody, setCookie } from "nitro/h3";
import { signJwt, verifyPassword } from "../../utils/auth";
import type { DbUser } from "../../utils/db";
import { db } from "../../utils/db";

export default defineHandler(async (event) => {
  const { email, password } = await readBody(event);

  if (!email || !password) {
    throw new HTTPError({
      statusCode: 400,
      message: "Email e senha são obrigatórios",
    });
  }

  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as
    | DbUser
    | undefined;

  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new HTTPError({ statusCode: 401, message: "Credenciais inválidas" });
  }

  const token = signJwt({ sub: user.id, email: user.email, name: user.name });

  // httpOnly cookie carries the actual token (inaccessible to JS)
  setCookie(event, "token", token, {
    httpOnly: true,
    path: "/",
    sameSite: "strict",
    maxAge: 60 * 60 * 8, // 8 hours
  });

  // Readable cookie carries only display info (no sensitive data)
  setCookie(
    event,
    "user_info",
    JSON.stringify({ sub: user.id, email: user.email, name: user.name }),
    {
      httpOnly: false,
      path: "/",
      sameSite: "strict",
      maxAge: 60 * 60 * 8,
    },
  );

  return { ok: true };
});
