import { defineHandler } from "nitro/h3";
import { requireAuth } from "../../utils/auth";
import { db } from "../../utils/db";

export default defineHandler((event) => {
  requireAuth(event);
  return db.prepare("SELECT * FROM events").all();
});
