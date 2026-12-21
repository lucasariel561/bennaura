import { type AnyColumn, sql } from "drizzle-orm";

function escaparLike(texto: string): string {
  return texto.replace(/[\\%_]/g, "\\$&");
}

// Busca el texto dentro de la columna sin importar mayúsculas ni acentos
// (la base compara por defecto distinguiendo las dos cosas).
export function contiene(columna: AnyColumn, texto: string) {
  return sql`${columna} COLLATE utf8mb4_general_ci LIKE ${`%${escaparLike(texto)}%`}`;
}
