import { defineHandler, HTTPError, readBody } from "nitro/h3";
import { requireAuth } from "../../utils/auth";
import { db, newId } from "../../utils/db";

export default defineHandler(async (event) => {
  requireAuth(event);
  const body: any = await readBody(event);

  if (!body.name || !body.date || !body.location) {
    throw new HTTPError({
      statusCode: 400,
      message: "Campos obrigatórios: name, date, location",
    });
  }

  const id = newId();
  db.prepare(
    "INSERT INTO events (id, name, date, location, status) VALUES (?, ?, ?, ?, ?)",
  ).run(id, body.name, body.date, body.location, body.status ?? "active");

  return db.prepare("SELECT * FROM events WHERE id = ?").get(id);
});
