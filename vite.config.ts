import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { extname } from "node:path";
import { defineConfig } from "vite";

const fixNitroExtensions = {
  name: "fix-nitro-extensions",
  resolveId(id: string) {
    if (
      id.includes("/nitro/dist/runtime/") &&
      (!extname(id) || id.endsWith(".dev"))
    ) {
      return id + ".mjs";
    }
  },
};

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    fixNitroExtensions,
    nitro({ serverDir: "./server" }),
  ],
  resolve: {
    tsconfigPaths: true,
    extensions: [".tsx", ".ts", ".jsx", ".js", ".json"],
  },
});
