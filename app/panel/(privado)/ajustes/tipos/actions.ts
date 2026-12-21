"use server";

import { asc, eq, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import { tipos } from "@/lib/db/schema";
import {
  buscarDuplicado,
  esErrorDuplicado,
  reordenarIds,
  validarTipo,
} from "@/lib/negocio/listas";

export type ValoresTipo = {
  nombre: string;
  activo: boolean;
};

export type EstadoTipo = {
  error?: string;
  valores?: ValoresTipo;
  intento?: number;
};

const esquemaId = z.number().int().positive();
const esquemaIdOpcional = esquemaId.nullable();
const esquemaEstado = z.object({
  id: esquemaId,
  activo: z.boolean(),
});
const esquemaMover = z.object({
  id: esquemaId,
  hacia: z.union([z.literal(-1), z.literal(1)]),
});

export async function guardarTipo(
  id: number | null,
  previo: EstadoTipo,
  formData: FormData,
): Promise<EstadoTipo> {
  await exigirSesion();

  const intento = (previo.intento ?? 0) + 1;
  const idValidado = esquemaIdOpcional.safeParse(id);
  if (!idValidado.success) {
    return { error: "El tipo no es válido.", intento };
  }

  const valores: ValoresTipo = {
    nombre: String(formData.get("nombre") ?? ""),
    activo: formData.get("activo") === "on",
  };

  const existentes = await db
    .select({ id: tipos.id, nombre: tipos.nombre, slug: tipos.slug })
    .from(tipos);

  if (idValidado.data === null) {
    const validado = validarTipo(valores, true);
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
        error: "Ya existe un tipo con ese nombre.",
        valores,
        intento,
      };
    }
    if (duplicado === "slug") {
      return {
        error: `Ya existe un tipo con esa dirección (${validado.datos.slug}). Probá con otro nombre.`,
        valores,
        intento,
      };
    }

    try {
      const [{ ultimo }] = await db
        .select({ ultimo: max(tipos.orden) })
        .from(tipos);
      await db.insert(tipos).values({
        nombre: validado.datos.nombre,
        slug: validado.datos.slug,
        activo: validado.datos.activo,
        orden: (ultimo ?? -1) + 1,
      });
    } catch (error) {
      if (esErrorDuplicado(error)) {
        return {
          error: "Ya existe un tipo con ese nombre o dirección.",
          valores,
          intento,
        };
      }
      throw error;
    }
  } else {
    const validado = validarTipo(valores, false);
    if (!validado.ok) {
      return { error: validado.error, valores, intento };
    }
    const duplicado = buscarDuplicado(existentes, {
      id: idValidado.data,
      nombre: validado.datos.nombre,
    });
    if (duplicado) {
      return {
        error: "Ya existe un tipo con ese nombre.",
        valores,
        intento,
      };
    }

    try {
      // El slug no se modifica al editar para no romper secciones del inicio ni links compartidos.
      await db
        .update(tipos)
        .set({
          nombre: validado.datos.nombre,
          activo: validado.datos.activo,
        })
        .where(eq(tipos.id, idValidado.data));
    } catch (error) {
      if (esErrorDuplicado(error)) {
        return {
          error: "Ya existe un tipo con ese nombre.",
          valores,
          intento,
        };
      }
      throw error;
    }
  }

  revalidatePath("/", "layout");
  redirect("/panel/ajustes/tipos?aviso=Tipo%20guardado");
}

export async function cambiarEstadoTipo(id: number, activo: boolean) {
  await exigirSesion();

  const validado = esquemaEstado.safeParse({ id, activo });
  if (!validado.success) {
    return;
  }

  await db
    .update(tipos)
    .set({ activo: validado.data.activo })
    .where(eq(tipos.id, validado.data.id));

  revalidatePath("/", "layout");
}

export async function moverTipo(id: number, hacia: -1 | 1) {
  await exigirSesion();

  const validado = esquemaMover.safeParse({ id, hacia });
  if (!validado.success) {
    return;
  }

  const lista = await db
    .select({ id: tipos.id, orden: tipos.orden })
    .from(tipos)
    .orderBy(asc(tipos.orden), asc(tipos.nombre), asc(tipos.id));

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
      await tx.update(tipos).set({ orden }).where(eq(tipos.id, filaId));
    }
  });

  revalidatePath("/", "layout");
}
