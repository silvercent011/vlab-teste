import { defineHandler, HTTPError, readBody } from "nitro/h3";
import { requireAuth } from "../../utils/auth";
import type { DbEvent } from "../../utils/db";
import { db } from "../../utils/db";

export default defineHandler(async (event) => {
  requireAuth(event);
  const id = event.context.params?.id;
  const existing = db.prepare("SELECT * FROM events WHERE id = ?").get(id) as
    | DbEvent
    | undefined;

  if (!existing) {
    throw new HTTPError({ statusCode: 404, message: "Evento não encontrado" });
  }

  const body: any = await readBody(event);
  db.prepare(
    "UPDATE events SET name = ?, date = ?, location = ?, status = ? WHERE id = ?",
  ).run(
    body.name ?? existing.name,
    body.date ?? existing.date,
    body.location ?? existing.location,
    body.status ?? existing.status,
    id,
  );

  return db.prepare("SELECT * FROM events WHERE id = ?").get(id);
});
