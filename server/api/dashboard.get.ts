import { defineHandler } from "nitro/h3";
import { requireAuth } from "../utils/auth";
import { db, toParticipant } from "../utils/db";

export default defineHandler((event) => {
  requireAuth(event);
  const { n: totalEvents } = db
    .prepare("SELECT COUNT(*) as n FROM events")
    .get() as { n: number };
  const { n: totalParticipants } = db
    .prepare("SELECT COUNT(*) as n FROM participants")
    .get() as { n: number };

  const upcomingEvents = db
    .prepare(
      "SELECT * FROM events WHERE status = 'active' AND date > ? ORDER BY date ASC LIMIT 3",
    )
    .all(new Date().toISOString());

  const recentCheckins = (
    db
      .prepare(
        "SELECT * FROM participants WHERE checkedIn = 1 ORDER BY rowid DESC LIMIT 5",
      )
      .all() as Record<string, unknown>[]
  ).map(toParticipant);

  return { totalEvents, totalParticipants, upcomingEvents, recentCheckins };
});
