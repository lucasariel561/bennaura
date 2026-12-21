"use server";

import { asc, eq, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import { mediosPago } from "@/lib/db/schema";
import {
  buscarDuplicado,
  esErrorDuplicado,
  reordenarIds,
  validarMedioPago,
} from "@/lib/negocio/listas";

export type ValoresMedioPago = {
  nombre: string;
  activo: boolean;
};

export type EstadoMedioPago = {
  error?: string;
  valores?: ValoresMedioPago;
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

export async function guardarMedioPago(
  id: number | null,
  previo: EstadoMedioPago,
  formData: FormData,
): Promise<EstadoMedioPago> {
  await exigirSesion();

  const intento = (previo.intento ?? 0) + 1;
  const idValidado = esquemaIdOpcional.safeParse(id);
  if (!idValidado.success) {
    return { error: "El medio de pago no es válido.", intento };
  }

  const valores: ValoresMedioPago = {
    nombre: String(formData.get("nombre") ?? ""),
    activo: formData.get("activo") === "on",
  };

  const validado = validarMedioPago(valores);
  if (!validado.ok) {
    return { error: validado.error, valores, intento };
  }

  const existentes = await db
    .select({ id: mediosPago.id, nombre: mediosPago.nombre })
    .from(mediosPago);

  const duplicado = buscarDuplicado(existentes, {
    id: idValidado.data,
    nombre: validado.datos.nombre,
  });
  if (duplicado) {
    return {
      error: "Ya existe un medio de pago con ese nombre.",
      valores,
      intento,
    };
  }

  try {
    if (idValidado.data === null) {
      const [{ ultimo }] = await db
        .select({ ultimo: max(mediosPago.orden) })
        .from(mediosPago);
      await db.insert(mediosPago).values({
        nombre: validado.datos.nombre,
        activo: validado.datos.activo,
        orden: (ultimo ?? -1) + 1,
      });
    } else {
      await db
        .update(mediosPago)
        .set({
          nombre: validado.datos.nombre,
          activo: validado.datos.activo,
        })
        .where(eq(mediosPago.id, idValidado.data));
    }
  } catch (error) {
    if (esErrorDuplicado(error)) {
      return {
        error: "Ya existe un medio de pago con ese nombre.",
        valores,
        intento,
      };
    }
    throw error;
  }

  revalidatePath("/", "layout");
  redirect("/panel/ajustes/medios-de-pago?aviso=Medio%20de%20pago%20guardado");
}

export async function cambiarEstadoMedioPago(id: number, activo: boolean) {
  await exigirSesion();

  const validado = esquemaEstado.safeParse({ id, activo });
  if (!validado.success) {
    return;
  }

  await db
    .update(mediosPago)
    .set({ activo: validado.data.activo })
    .where(eq(mediosPago.id, validado.data.id));

  revalidatePath("/", "layout");
}

export async function moverMedioPago(id: number, hacia: -1 | 1) {
  await exigirSesion();

  const validado = esquemaMover.safeParse({ id, hacia });
  if (!validado.success) {
    return;
  }

  const lista = await db
    .select({ id: mediosPago.id, orden: mediosPago.orden })
    .from(mediosPago)
    .orderBy(
      asc(mediosPago.orden),
      asc(mediosPago.nombre),
      asc(mediosPago.id),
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
        .update(mediosPago)
        .set({ orden })
        .where(eq(mediosPago.id, filaId));
    }
  });

  revalidatePath("/", "layout");
}
