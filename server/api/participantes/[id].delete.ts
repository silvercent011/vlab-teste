import { defineHandler, HTTPError } from "nitro/h3";
import { requireAuth } from "../../utils/auth";
import { db } from "../../utils/db";

export default defineHandler((event) => {
  requireAuth(event);
  const id = event.context.params?.id;
  const result = db.prepare("DELETE FROM participants WHERE id = ?").run(id);

  if (result.changes === 0) {
    throw new HTTPError({
      statusCode: 404,
      message: "Participante não encontrado",
    });
  }

  return { ok: true };
});
