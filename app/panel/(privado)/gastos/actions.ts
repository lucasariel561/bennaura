"use server";

import { eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import { gastos } from "@/lib/db/schema";
import { resolverCategoria, validarGasto } from "@/lib/negocio/gastos";

export type ValoresGasto = {
  fecha: string;
  concepto: string;
  categoria: string;
  monto: string;
};

export type EstadoGasto = {
  error?: string;
  valores?: ValoresGasto;
  intento?: number;
};

const esquemaId = z.number().int().positive();
const esquemaIdOpcional = esquemaId.nullable();

export async function guardarGasto(
  id: number | null,
  previo: EstadoGasto,
  formData: FormData,
): Promise<EstadoGasto> {
  await exigirSesion();

  const intento = (previo.intento ?? 0) + 1;
  const idValidado = esquemaIdOpcional.safeParse(id);
  if (!idValidado.success) {
    return { error: "El gasto no es válido.", intento };
  }

  const valores: ValoresGasto = {
    fecha: String(formData.get("fecha") ?? ""),
    concepto: String(formData.get("concepto") ?? ""),
    categoria: String(formData.get("categoria") ?? ""),
    monto: String(formData.get("monto") ?? ""),
  };

  const validado = validarGasto(valores);
  if (!validado.ok) {
    return { error: validado.error, valores, intento };
  }

  // Al editar no se compara con el propio gasto, así se puede corregir cómo quedó escrita la categoría.
  const existentes = await db
    .selectDistinct({ categoria: gastos.categoria })
    .from(gastos)
    .where(
      idValidado.data === null ? undefined : ne(gastos.id, idValidado.data),
    );
  const categoriaFinal = resolverCategoria(
    validado.datos.categoria,
    existentes.map((fila) => fila.categoria),
  );

  const fila = {
    fecha: validado.datos.fecha,
    concepto: validado.datos.concepto,
    categoria: categoriaFinal,
    monto: validado.datos.monto,
  };

  if (idValidado.data === null) {
    await db.insert(gastos).values(fila);
  } else {
    await db.update(gastos).set(fila).where(eq(gastos.id, idValidado.data));
  }

  revalidatePath("/panel", "layout");
  redirect("/panel/gastos?aviso=Gasto%20guardado");
}

export async function borrarGasto(id: number) {
  await exigirSesion();

  const validado = esquemaId.safeParse(id);
  if (!validado.success) {
    return;
  }

  await db.delete(gastos).where(eq(gastos.id, validado.data));

  revalidatePath("/panel", "layout");
  redirect("/panel/gastos?aviso=Gasto%20borrado");
}
