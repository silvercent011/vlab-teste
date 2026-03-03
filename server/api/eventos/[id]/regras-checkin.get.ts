import { defineHandler } from "nitro/h3";
import { requireAuth } from "../../../utils/auth";
import { db, toRule } from "../../../utils/db";

export default defineHandler((event) => {
  requireAuth(event);
  const id = event.context.params?.id;
  const rows = db
    .prepare("SELECT * FROM checkin_rules WHERE eventId = ?")
    .all(id) as Record<string, unknown>[];
  return rows.map(toRule);
});
