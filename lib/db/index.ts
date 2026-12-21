import { connect } from "@tidbcloud/serverless";
import { drizzle } from "drizzle-orm/tidb-serverless";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("Falta la variable de entorno DATABASE_URL");
}

// El driver pide todo con "no-store" y Next no deja prerenderizar páginas que hagan eso.
// Usamos siempre el fetch original: si no, el build pasa o falla según el orden de carga.
// Si Next deja de exponerlo, se usa el común y el build vuelve a avisar con ese error.
const client = connect({
  url: process.env.DATABASE_URL,
  fetch: (url, opciones) => {
    const actual = globalThis.fetch as typeof fetch & {
      _nextOriginalFetch?: typeof fetch;
    };
    return (actual._nextOriginalFetch ?? actual)(url, opciones);
  },
});

export const db = drizzle(client, { schema });
