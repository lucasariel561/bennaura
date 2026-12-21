"use server";

import { and, asc, eq, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import { colecciones, fotos } from "@/lib/db/schema";
import { borrarFoto, subirFoto, validarFoto } from "@/lib/fotos";
import { reordenarIds } from "@/lib/negocio/listas";

const esquemaId = z.number().int().positive();
const esquemaMover = z.object({
  coleccionId: esquemaId,
  fotoId: esquemaId,
  hacia: z.union([z.literal(-1), z.literal(1)]),
});
const esquemaBorrar = z.object({
  coleccionId: esquemaId,
  fotoId: esquemaId,
});

function refrescar(coleccionId: number) {
  revalidatePath(`/panel/ajustes/colecciones/${coleccionId}`);
  revalidatePath("/panel/ajustes/colecciones");
  revalidatePath("/", "layout");
}

export async function subirFotoColeccion(
  coleccionId: number,
  formData: FormData,
): Promise<{ error?: string }> {
  await exigirSesion();

  const idValidado = esquemaId.safeParse(coleccionId);
  if (!idValidado.success) {
    return { error: "La colección no es válida." };
  }

  const archivo = formData.get("foto");
  if (!(archivo instanceof File)) {
    return { error: "No llegó ninguna foto." };
  }
  const problema = validarFoto(archivo.type, archivo.size);
  if (problema) {
    return { error: problema };
  }

  const [coleccion] = await db
    .select({ nombre: colecciones.nombre })
    .from(colecciones)
    .where(eq(colecciones.id, idValidado.data))
    .limit(1);
  if (!coleccion) {
    return { error: "La colección no existe." };
  }

  let url: string;
  try {
    url = await subirFoto(archivo, "colecciones", coleccion.nombre);
  } catch {
    return {
      error: "No se pudo subir la foto. Revisá la conexión y probá de nuevo.",
    };
  }

  const [{ ultimo }] = await db
    .select({ ultimo: max(fotos.orden) })
    .from(fotos)
    .where(eq(fotos.coleccionId, idValidado.data));
  await db.insert(fotos).values({
    url,
    coleccionId: idValidado.data,
    orden: (ultimo ?? -1) + 1,
    alt: coleccion.nombre,
  });

  refrescar(idValidado.data);
  return {};
}

export async function moverFotoColeccion(
  coleccionId: number,
  fotoId: number,
  hacia: -1 | 1,
) {
  await exigirSesion();

  const validado = esquemaMover.safeParse({ coleccionId, fotoId, hacia });
  if (!validado.success) {
    return;
  }

  const lista = await db
    .select({ id: fotos.id, orden: fotos.orden })
    .from(fotos)
    .where(eq(fotos.coleccionId, validado.data.coleccionId))
    .orderBy(asc(fotos.orden), asc(fotos.id));

  const nuevoOrden = reordenarIds(
    lista.map((f) => f.id),
    validado.data.fotoId,
    validado.data.hacia,
  );
  if (!nuevoOrden) {
    return;
  }

  await db.transaction(async (tx) => {
    for (const [orden, id] of nuevoOrden.entries()) {
      // Solo se escriben las filas que cambian de lugar.
      if (lista.find((f) => f.id === id)?.orden === orden) {
        continue;
      }
      await tx.update(fotos).set({ orden }).where(eq(fotos.id, id));
    }
  });

  refrescar(validado.data.coleccionId);
}

export async function borrarFotoColeccion(coleccionId: number, fotoId: number) {
  await exigirSesion();

  const validado = esquemaBorrar.safeParse({ coleccionId, fotoId });
  if (!validado.success) {
    return;
  }

  const [foto] = await db
    .select({ url: fotos.url })
    .from(fotos)
    .where(
      and(
        eq(fotos.id, validado.data.fotoId),
        eq(fotos.coleccionId, validado.data.coleccionId),
      ),
    )
    .limit(1);
  if (!foto) {
    return;
  }

  await db.delete(fotos).where(eq(fotos.id, validado.data.fotoId));
  try {
    await borrarFoto(foto.url);
  } catch {
    // Si falla el borrado en Blob, la foto ya no se muestra en el sitio.
  }

  refrescar(validado.data.coleccionId);
}
