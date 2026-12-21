"use server";

import { and, asc, eq, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { exigirSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import { fotos, productos } from "@/lib/db/schema";
import { borrarFoto, subirFoto, validarFoto } from "@/lib/fotos";

function refrescar(productoId: number) {
  revalidatePath(`/panel/productos/${productoId}`);
  revalidatePath("/panel/productos");
  revalidatePath("/", "layout");
}

// Sube una sola foto: el navegador llama a esta acción una vez por archivo.
export async function subirFotoProducto(
  productoId: number,
  formData: FormData,
): Promise<{ error?: string }> {
  await exigirSesion();

  const archivo = formData.get("foto");
  if (!(archivo instanceof File)) return { error: "No llegó ninguna foto." };
  const problema = validarFoto(archivo.type, archivo.size);
  if (problema) return { error: problema };

  const [producto] = await db
    .select({ nombre: productos.nombre })
    .from(productos)
    .where(eq(productos.id, productoId))
    .limit(1);
  if (!producto) return { error: "El producto no existe." };

  let url: string;
  try {
    url = await subirFoto(archivo, "productos", producto.nombre);
  } catch {
    return {
      error: "No se pudo subir la foto. Revisá la conexión y probá de nuevo.",
    };
  }

  const [{ ultimo }] = await db
    .select({ ultimo: max(fotos.orden) })
    .from(fotos)
    .where(eq(fotos.productoId, productoId));
  await db.insert(fotos).values({
    url,
    productoId,
    orden: (ultimo ?? -1) + 1,
    alt: producto.nombre,
  });

  refrescar(productoId);
  return {};
}

// Cambia de lugar una foto con la de al lado. La primera es la portada.
export async function moverFoto(
  productoId: number,
  fotoId: number,
  hacia: -1 | 1,
) {
  await exigirSesion();

  const lista = await db
    .select({ id: fotos.id })
    .from(fotos)
    .where(eq(fotos.productoId, productoId))
    .orderBy(asc(fotos.orden), asc(fotos.id));
  const desde = lista.findIndex((f) => f.id === fotoId);
  const hasta = desde + hacia;
  if (desde < 0 || hasta < 0 || hasta >= lista.length) return;

  [lista[desde], lista[hasta]] = [lista[hasta], lista[desde]];
  await db.transaction(async (tx) => {
    for (const [orden, foto] of lista.entries()) {
      await tx.update(fotos).set({ orden }).where(eq(fotos.id, foto.id));
    }
  });

  refrescar(productoId);
}

export async function borrarFotoProducto(productoId: number, fotoId: number) {
  await exigirSesion();

  const [foto] = await db
    .select({ url: fotos.url })
    .from(fotos)
    .where(and(eq(fotos.id, fotoId), eq(fotos.productoId, productoId)))
    .limit(1);
  if (!foto) return;

  await db.delete(fotos).where(eq(fotos.id, fotoId));
  try {
    await borrarFoto(foto.url);
  } catch {
    // La foto ya no se muestra; si Blob falla queda un archivo huérfano, que no molesta.
  }

  refrescar(productoId);
}
