import { defineHandler, HTTPError } from "nitro/h3";
import { requireAuth } from "../../utils/auth";
import { db, toParticipant } from "../../utils/db";

export default defineHandler((event) => {
  requireAuth(event);
  const id = event.context.params?.id;
  const row = db.prepare("SELECT * FROM participants WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined;
  if (!row)
    throw new HTTPError({
      statusCode: 404,
      message: "Participante não encontrado",
    });
  return toParticipant(row);
});
