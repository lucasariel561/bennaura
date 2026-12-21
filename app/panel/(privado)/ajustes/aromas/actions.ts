"use server";

import { asc, eq, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import { aromas } from "@/lib/db/schema";
import {
  buscarDuplicado,
  esErrorDuplicado,
  reordenarIds,
  validarAroma,
} from "@/lib/negocio/listas";

export type ValoresAroma = {
  nombre: string;
  personalidad: string;
  color: string;
  activo: boolean;
};

export type EstadoAroma = {
  error?: string;
  valores?: ValoresAroma;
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

export async function guardarAroma(
  id: number | null,
  previo: EstadoAroma,
  formData: FormData,
): Promise<EstadoAroma> {
  await exigirSesion();

  const intento = (previo.intento ?? 0) + 1;
  const idValidado = esquemaIdOpcional.safeParse(id);
  if (!idValidado.success) {
    return { error: "El aroma no es válido.", intento };
  }

  const valores: ValoresAroma = {
    nombre: String(formData.get("nombre") ?? ""),
    personalidad: String(formData.get("personalidad") ?? ""),
    color: String(formData.get("color") ?? ""),
    activo: formData.get("activo") === "on",
  };

  const validado = validarAroma(valores);
  if (!validado.ok) {
    return { error: validado.error, valores, intento };
  }

  const existentes = await db
    .select({ id: aromas.id, nombre: aromas.nombre })
    .from(aromas);

  const duplicado = buscarDuplicado(existentes, {
    id: idValidado.data,
    nombre: validado.datos.nombre,
  });
  if (duplicado) {
    return {
      error: "Ya existe un aroma con ese nombre.",
      valores,
      intento,
    };
  }

  try {
    if (idValidado.data === null) {
      const [{ ultimo }] = await db
        .select({ ultimo: max(aromas.orden) })
        .from(aromas);
      await db.insert(aromas).values({
        nombre: validado.datos.nombre,
        personalidad: validado.datos.personalidad,
        color: validado.datos.color,
        activo: validado.datos.activo,
        orden: (ultimo ?? -1) + 1,
      });
    } else {
      await db
        .update(aromas)
        .set({
          nombre: validado.datos.nombre,
          personalidad: validado.datos.personalidad,
          color: validado.datos.color,
          activo: validado.datos.activo,
        })
        .where(eq(aromas.id, idValidado.data));
    }
  } catch (error) {
    if (esErrorDuplicado(error)) {
      return {
        error: "Ya existe un aroma con ese nombre.",
        valores,
        intento,
      };
    }
    throw error;
  }

  revalidatePath("/", "layout");
  redirect("/panel/ajustes/aromas?aviso=Aroma%20guardado");
}

export async function cambiarEstadoAroma(id: number, activo: boolean) {
  await exigirSesion();

  const validado = esquemaEstado.safeParse({ id, activo });
  if (!validado.success) {
    return;
  }

  await db
    .update(aromas)
    .set({ activo: validado.data.activo })
    .where(eq(aromas.id, validado.data.id));

  revalidatePath("/", "layout");
}

export async function moverAroma(id: number, hacia: -1 | 1) {
  await exigirSesion();

  const validado = esquemaMover.safeParse({ id, hacia });
  if (!validado.success) {
    return;
  }

  const lista = await db
    .select({ id: aromas.id, orden: aromas.orden })
    .from(aromas)
    .orderBy(asc(aromas.orden), asc(aromas.nombre), asc(aromas.id));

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
      await tx.update(aromas).set({ orden }).where(eq(aromas.id, filaId));
    }
  });

  revalidatePath("/", "layout");
}
