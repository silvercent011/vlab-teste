import { defineHandler, HTTPError, readBody } from "nitro/h3";
import { requireAuth } from "../../utils/auth";
import { db, newId, toParticipant } from "../../utils/db";

export default defineHandler(async (event) => {
  requireAuth(event);
  const body: any = await readBody(event);

  if (!body.name || !body.email || !body.eventId) {
    throw new HTTPError({
      statusCode: 400,
      message: "Campos obrigatórios: name, email, eventId",
    });
  }

  const id = newId();
  db.prepare(
    "INSERT INTO participants (id, name, email, eventId, checkedIn) VALUES (?, ?, ?, ?, ?)",
  ).run(id, body.name, body.email, body.eventId, body.checkedIn ? 1 : 0);

  return toParticipant(
    db.prepare("SELECT * FROM participants WHERE id = ?").get(id) as Record<
      string,
      unknown
    >,
  );
});
