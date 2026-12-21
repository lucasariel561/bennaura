import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { productos } from "@/lib/db/schema";
import { formatoPesos } from "@/lib/negocio/dinero";

export async function cargarProductos() {
  const filas = await db
    .select({
      id: productos.id,
      nombre: productos.nombre,
      precio: productos.precioVenta,
    })
    .from(productos)
    .where(eq(productos.activo, true))
    .orderBy(asc(productos.nombre));
  return filas.map((p) => ({ ...p, precio: formatoPesos(p.precio) }));
}
