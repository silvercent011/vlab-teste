import { defineHandler } from "nitro/h3";
import { requireAuth } from "../../utils/auth";
import { db, toParticipant } from "../../utils/db";

export default defineHandler((event) => {
  requireAuth(event);
  const rows = db.prepare("SELECT * FROM participants").all() as Record<
    string,
    unknown
  >[];
  return rows.map(toParticipant);
});
