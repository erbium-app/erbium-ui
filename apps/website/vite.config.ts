import { icons } from "@erbium-ui/icons/vite";
import { sourceInspector } from "@erbium/devtools/vite";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

export default defineConfig({
  plugins: [
    sourceInspector(),
    icons(),
    tailwindcss(),
    tanstackStart(),
    // React Compiler through oxc-transform-react, as in the docs. Keep react() after
    // tanstackStart(): both run as "pre" plugins in array order, so the compiler sees route
    // components after Start splits them.
    react({ compiler: true }),
  ],
  preview: { host: "127.0.0.1", port: 3004, strictPort: true },
  resolve: { tsconfigPaths: true },
  server: { host: "127.0.0.1", port: 3003, strictPort: true },
});
