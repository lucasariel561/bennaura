"use server";

import { asc, eq, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import { zonasEntrega } from "@/lib/db/schema";
import {
  buscarDuplicado,
  esErrorDuplicado,
  reordenarIds,
  validarZonaEntrega,
} from "@/lib/negocio/listas";

export type ValoresZonaEntrega = {
  nombre: string;
  costo: string;
  activo: boolean;
};

export type EstadoZonaEntrega = {
  error?: string;
  valores?: ValoresZonaEntrega;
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

export async function guardarZonaEntrega(
  id: number | null,
  previo: EstadoZonaEntrega,
  formData: FormData,
): Promise<EstadoZonaEntrega> {
  await exigirSesion();

  const intento = (previo.intento ?? 0) + 1;
  const idValidado = esquemaIdOpcional.safeParse(id);
  if (!idValidado.success) {
    return { error: "La zona de entrega no es válida.", intento };
  }

  const valores: ValoresZonaEntrega = {
    nombre: String(formData.get("nombre") ?? ""),
    costo: String(formData.get("costo") ?? ""),
    activo: formData.get("activo") === "on",
  };

  const validado = validarZonaEntrega(valores);
  if (!validado.ok) {
    return { error: validado.error, valores, intento };
  }

  const existentes = await db
    .select({ id: zonasEntrega.id, nombre: zonasEntrega.nombre })
    .from(zonasEntrega);

  const duplicado = buscarDuplicado(existentes, {
    id: idValidado.data,
    nombre: validado.datos.nombre,
  });
  if (duplicado) {
    return {
      error: "Ya existe una zona de entrega con ese nombre.",
      valores,
      intento,
    };
  }

  try {
    if (idValidado.data === null) {
      const [{ ultimo }] = await db
        .select({ ultimo: max(zonasEntrega.orden) })
        .from(zonasEntrega);
      await db.insert(zonasEntrega).values({
        nombre: validado.datos.nombre,
        costo: validado.datos.costo,
        activo: validado.datos.activo,
        orden: (ultimo ?? -1) + 1,
      });
    } else {
      await db
        .update(zonasEntrega)
        .set({
          nombre: validado.datos.nombre,
          costo: validado.datos.costo,
          activo: validado.datos.activo,
        })
        .where(eq(zonasEntrega.id, idValidado.data));
    }
  } catch (error) {
    if (esErrorDuplicado(error)) {
      return {
        error: "Ya existe una zona de entrega con ese nombre.",
        valores,
        intento,
      };
    }
    throw error;
  }

  revalidatePath("/", "layout");
  redirect("/panel/ajustes/zonas?aviso=Zona%20de%20entrega%20guardada");
}

export async function cambiarEstadoZonaEntrega(id: number, activo: boolean) {
  await exigirSesion();

  const validado = esquemaEstado.safeParse({ id, activo });
  if (!validado.success) {
    return;
  }

  await db
    .update(zonasEntrega)
    .set({ activo: validado.data.activo })
    .where(eq(zonasEntrega.id, validado.data.id));

  revalidatePath("/", "layout");
}

export async function moverZonaEntrega(id: number, hacia: -1 | 1) {
  await exigirSesion();

  const validado = esquemaMover.safeParse({ id, hacia });
  if (!validado.success) {
    return;
  }

  const lista = await db
    .select({ id: zonasEntrega.id, orden: zonasEntrega.orden })
    .from(zonasEntrega)
    .orderBy(
      asc(zonasEntrega.orden),
      asc(zonasEntrega.nombre),
      asc(zonasEntrega.id),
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
        .update(zonasEntrega)
        .set({ orden })
        .where(eq(zonasEntrega.id, filaId));
    }
  });

  revalidatePath("/", "layout");
}
