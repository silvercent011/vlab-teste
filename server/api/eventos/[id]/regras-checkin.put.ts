import { defineHandler, readBody } from "nitro/h3";
import { requireAuth } from "../../../utils/auth";
import type { DbCheckinRule } from "../../../utils/db";
import { db, toRule } from "../../../utils/db";

export default defineHandler(async (event) => {
  requireAuth(event);
  const id = event.context.params?.id;
  const rules: DbCheckinRule[] = await readBody(event);

  const replace = db.transaction(() => {
    db.prepare("DELETE FROM checkin_rules WHERE eventId = ?").run(id);
    const insert = db.prepare(
      "INSERT INTO checkin_rules (id, eventId, name, openMinutesBefore, closeMinutesAfter, required, active) VALUES (?, ?, ?, ?, ?, ?, ?)",
    );
    for (const r of rules) {
      insert.run(
        r.id,
        id,
        r.name,
        r.openMinutesBefore,
        r.closeMinutesAfter,
        r.required ? 1 : 0,
        r.active ? 1 : 0,
      );
    }
  });

  replace();

  const rows = db
    .prepare("SELECT * FROM checkin_rules WHERE eventId = ?")
    .all(id) as Record<string, unknown>[];
  return rows.map(toRule);
});
