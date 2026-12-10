import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    css: true,
    server: {
      deps: {
        inline: ["@primer/react"],
      },
    },
    setupFiles: ["./src/test/setup.ts"],
  },
});
