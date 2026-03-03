import { defineHandler, HTTPError, readBody } from "nitro/h3";
import { requireAuth } from "../../utils/auth";
import type { DbParticipant } from "../../utils/db";
import { db, toParticipant } from "../../utils/db";

export default defineHandler(async (event) => {
  requireAuth(event);
  const id = event.context.params?.id;

  const existing: any = db
    .prepare("SELECT * FROM participants WHERE id = ?")
    .get(id) as DbParticipant & { checkedIn: number };

  if (!existing) {
    throw new HTTPError({
      statusCode: 404,
      message: "Participante não encontrado",
    });
  }

  const body: any = await readBody(event);
  const checkedIn =
    body.checkedIn !== undefined ? body.checkedIn : existing.checkedIn;

  db.prepare(
    "UPDATE participants SET name = ?, email = ?, eventId = ?, checkedIn = ? WHERE id = ?",
  ).run(
    body.name ?? existing.name,
    body.email ?? existing.email,
    body.eventId ?? existing.eventId,
    checkedIn ? 1 : 0,
    id,
  );

  return toParticipant(
    db.prepare("SELECT * FROM participants WHERE id = ?").get(id) as Record<
      string,
      unknown
    >,
  );
});
