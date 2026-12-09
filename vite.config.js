import { defineConfig } from "vite";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const input = Object.fromEntries(readdirSync(new URL("./", import.meta.url)).filter(name => name.endsWith(".html")).map(name => [name.slice(0, -5), fileURLToPath(new URL(name, import.meta.url))]));
export default defineConfig({ build: { rollupOptions: { input } } });
