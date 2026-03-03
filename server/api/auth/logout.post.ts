import { defineHandler, deleteCookie } from "nitro/h3";

export default defineHandler((event) => {
  deleteCookie(event, "token", { path: "/" });
  deleteCookie(event, "user_info", { path: "/" });
  return { ok: true };
});
