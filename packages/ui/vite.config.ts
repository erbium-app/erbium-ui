import { defineConfig } from "vite-plus";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["test/**/*.test.{ts,tsx}"],
    pool: "threads",
    setupFiles: ["./test/setup.ts"],
  },
});
