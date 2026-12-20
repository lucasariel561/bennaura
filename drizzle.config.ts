import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

if (existsSync(".env.local")) {
  process.loadEnvFile?.(".env.local");
} else if (existsSync(".env")) {
  process.loadEnvFile?.(".env");
}

function normalizarUrlMigracion(rawUrl: string | undefined): string {
  if (!rawUrl) {
    return "";
  }
  try {
    const parsed = new URL(rawUrl);
    if (
      parsed.hostname.endsWith(".tidbcloud.com") &&
      !parsed.searchParams.has("ssl")
    ) {
      parsed.searchParams.set("ssl", '{"rejectUnauthorized":true}');
      return parsed.toString();
    }
  } catch {
    // Si la URL no es válida, dejamos que drizzle-kit muestre el error.
  }
  return rawUrl;
}

export default defineConfig({
  dialect: "mysql",
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: normalizarUrlMigracion(process.env.DATABASE_URL),
  },
});
