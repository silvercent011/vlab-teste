import { defineHandler, HTTPError } from "nitro/h3";
import { requireAuth } from "../../utils/auth";
import { db } from "../../utils/db";

export default defineHandler((event) => {
  requireAuth(event);
  const id = event.context.params?.id;
  const found = db.prepare("SELECT * FROM events WHERE id = ?").get(id);
  if (!found)
    throw new HTTPError({ statusCode: 404, message: "Evento não encontrado" });
  return found;
});
