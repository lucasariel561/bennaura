"use server";

import { and, asc, eq, inArray, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import { colecciones, productoColecciones, productos } from "@/lib/db/schema";
import {
  buscarDuplicado,
  esErrorDuplicado,
  reordenarIds,
  validarColeccion,
} from "@/lib/negocio/listas";

export type ValoresColeccion = {
  nombre: string;
  descripcion: string;
  visible: boolean;
  productos: number[];
};

export type EstadoColeccion = {
  error?: string;
  valores?: ValoresColeccion;
  intento?: number;
};

const esquemaId = z.number().int().positive();
const esquemaIdOpcional = esquemaId.nullable();
const esquemaProductos = z.array(z.coerce.number().int().positive()).max(500);
const esquemaVisibilidad = z.object({
  id: esquemaId,
  visible: z.boolean(),
});
const esquemaMover = z.object({
  id: esquemaId,
  hacia: z.union([z.literal(-1), z.literal(1)]),
});

type Transaccion = Parameters<Parameters<typeof db.transaction>[0]>[0];

// Solo toca los productos activos, que son los que se ven en el formulario.
async function guardarProductos(
  tx: Transaccion,
  coleccionId: number,
  elegidos: number[],
) {
  const activos = (
    await tx
      .select({ id: productos.id })
      .from(productos)
      .where(eq(productos.activo, true))
  ).map((p) => p.id);
  if (activos.length === 0) {
    return;
  }
  await tx
    .delete(productoColecciones)
    .where(
      and(
        eq(productoColecciones.coleccionId, coleccionId),
        inArray(productoColecciones.productoId, activos),
      ),
    );
  const filas = activos
    .filter((id) => elegidos.includes(id))
    .map((productoId) => ({ productoId, coleccionId }));
  if (filas.length > 0) {
    await tx.insert(productoColecciones).values(filas);
  }
}

export async function guardarColeccion(
  id: number | null,
  previo: EstadoColeccion,
  formData: FormData,
): Promise<EstadoColeccion> {
  await exigirSesion();

  const intento = (previo.intento ?? 0) + 1;
  const idValidado = esquemaIdOpcional.safeParse(id);
  if (!idValidado.success) {
    return { error: "La colección no es válida.", intento };
  }

  const elegidos = esquemaProductos.safeParse(formData.getAll("productos"));
  if (!elegidos.success) {
    return { error: "Hay un producto que no es válido.", intento };
  }
  const valores: ValoresColeccion = {
    nombre: String(formData.get("nombre") ?? ""),
    descripcion: String(formData.get("descripcion") ?? ""),
    visible: formData.get("visible") === "on",
    productos: elegidos.data,
  };

  const existentes = await db
    .select({
      id: colecciones.id,
      nombre: colecciones.nombre,
      slug: colecciones.slug,
    })
    .from(colecciones);

  let nuevaId: number | null = null;

  if (idValidado.data === null) {
    const validado = validarColeccion(valores, true);
    if (!validado.ok) {
      return { error: validado.error, valores, intento };
    }
    const duplicado = buscarDuplicado(existentes, {
      id: null,
      nombre: validado.datos.nombre,
      slug: validado.datos.slug,
    });
    if (duplicado === "nombre") {
      return {
        error: "Ya existe una colección con ese nombre.",
        valores,
        intento,
      };
    }
    if (duplicado === "slug") {
      return {
        error: `Ya existe una colección con esa dirección (${validado.datos.slug}). Probá con otro nombre.`,
        valores,
        intento,
      };
    }

    try {
      const [{ ultimo }] = await db
        .select({ ultimo: max(colecciones.orden) })
        .from(colecciones);
      nuevaId = await db.transaction(async (tx) => {
        const [creada] = await tx
          .insert(colecciones)
          .values({
            nombre: validado.datos.nombre,
            slug: validado.datos.slug,
            descripcion: validado.datos.descripcion,
            visible: validado.datos.visible,
            orden: (ultimo ?? -1) + 1,
          })
          .$returningId();
        await guardarProductos(tx, creada.id, valores.productos);
        return creada.id;
      });
    } catch (error) {
      if (esErrorDuplicado(error)) {
        return {
          error: "Ya existe una colección con ese nombre o dirección.",
          valores,
          intento,
        };
      }
      throw error;
    }
  } else {
    const validado = validarColeccion(valores, false);
    if (!validado.ok) {
      return { error: validado.error, valores, intento };
    }
    const duplicado = buscarDuplicado(existentes, {
      id: idValidado.data,
      nombre: validado.datos.nombre,
    });
    if (duplicado) {
      return {
        error: "Ya existe una colección con ese nombre.",
        valores,
        intento,
      };
    }

    try {
      // El slug no cambia al editar para mantener funcionando los links ya compartidos.
      const coleccionId = idValidado.data;
      await db.transaction(async (tx) => {
        await tx
          .update(colecciones)
          .set({
            nombre: validado.datos.nombre,
            descripcion: validado.datos.descripcion,
            visible: validado.datos.visible,
          })
          .where(eq(colecciones.id, coleccionId));
        await guardarProductos(tx, coleccionId, valores.productos);
      });
    } catch (error) {
      if (esErrorDuplicado(error)) {
        return {
          error: "Ya existe una colección con ese nombre.",
          valores,
          intento,
        };
      }
      throw error;
    }
  }

  revalidatePath("/", "layout");
  if (nuevaId !== null) {
    redirect(
      `/panel/ajustes/colecciones/${nuevaId}?aviso=${encodeURIComponent("Colección creada. Si querés, elegile una portada.")}`,
    );
  }
  redirect("/panel/ajustes/colecciones?aviso=Colecci%C3%B3n%20guardada");
}

export async function cambiarVisibilidadColeccion(
  id: number,
  visible: boolean,
) {
  await exigirSesion();

  const validado = esquemaVisibilidad.safeParse({ id, visible });
  if (!validado.success) {
    return;
  }

  await db
    .update(colecciones)
    .set({ visible: validado.data.visible })
    .where(eq(colecciones.id, validado.data.id));

  revalidatePath("/", "layout");
}

export async function moverColeccion(id: number, hacia: -1 | 1) {
  await exigirSesion();

  const validado = esquemaMover.safeParse({ id, hacia });
  if (!validado.success) {
    return;
  }

  const lista = await db
    .select({ id: colecciones.id, orden: colecciones.orden })
    .from(colecciones)
    .orderBy(
      asc(colecciones.orden),
      asc(colecciones.nombre),
      asc(colecciones.id),
    );

  const nuevoOrden = reordenarIds(
    lista.map((fila) => fila.id),
    validado.data.id,
    validado.data.hacia,
  );
  if (!nuevoOrden) {
    return;
  }

  await db.transaction(async (tx) => {
    for (const [orden, filaId] of nuevoOrden.entries()) {
      // Solo se escriben las filas que cambian de lugar.
      if (lista.find((f) => f.id === filaId)?.orden === orden) {
        continue;
      }
      await tx
        .update(colecciones)
        .set({ orden })
        .where(eq(colecciones.id, filaId));
    }
  });

  revalidatePath("/", "layout");
}
