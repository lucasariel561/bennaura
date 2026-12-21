import { asc, eq, isNotNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { fotos, productos } from "@/lib/db/schema";

export type ProductoElegible = {
  id: number;
  nombre: string;
  visible: boolean;
  foto: string | null;
};

// Productos activos con su foto principal, para elegirlos en una colección.
export async function getProductosElegibles(): Promise<ProductoElegible[]> {
  const [lista, susFotos] = await Promise.all([
    db
      .select({
        id: productos.id,
        nombre: productos.nombre,
        visible: productos.visible,
      })
      .from(productos)
      .where(eq(productos.activo, true))
      .orderBy(asc(productos.nombre)),
    db
      .select({ productoId: fotos.productoId, url: fotos.url })
      .from(fotos)
      .where(isNotNull(fotos.productoId))
      .orderBy(asc(fotos.orden), asc(fotos.id)),
  ]);
  return lista.map((producto) => ({
    ...producto,
    foto: susFotos.find((f) => f.productoId === producto.id)?.url ?? null,
  }));
}
