"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import { comprasInsumos, insumos } from "@/lib/db/schema";

const insumoSchema = z.object({
  nombre: z.string().trim().min(1, "Escribí un nombre.").max(120),
  unidad: z.string().trim().min(1, "Escribí una unidad.").max(20),
  categoria: z.enum(["material", "packaging"]),
  stockMinimo: z.coerce.number().min(0),
});
const compraSchema = z.object({
  fecha: z.string().date(),
  insumoId: z.coerce.number().int().positive(),
  cantidad: z.coerce.number().positive("La cantidad debe ser mayor a cero."),
  precioTotal: z.coerce.number().min(0, "El precio no puede ser negativo."),
  notas: z.string().trim().max(2000).optional(),
});
function leer(formData: FormData) {
  return Object.fromEntries(formData);
}
function actualizar() {
  revalidatePath("/panel/insumos");
  revalidatePath("/panel/insumos/compras");
  revalidatePath("/panel");
}

export async function guardarInsumo(formData: FormData) {
  await exigirSesion();
  const resultado = insumoSchema.safeParse(leer(formData));
  if (!resultado.success)
    redirect(
      `/panel/insumos/nuevo?error=${encodeURIComponent(resultado.error.issues[0].message)}`,
    );
  await db.insert(insumos).values({ ...resultado.data, stock: 0 });
  actualizar();
  redirect("/panel/insumos?aviso=Insumo%20guardado");
}
export async function editarInsumo(id: number, formData: FormData) {
  await exigirSesion();
  const resultado = insumoSchema.safeParse(leer(formData));
  if (!resultado.success)
    redirect(
      `/panel/insumos/${id}?error=${encodeURIComponent(resultado.error.issues[0].message)}`,
    );
  await db.update(insumos).set(resultado.data).where(eq(insumos.id, id));
  actualizar();
  redirect("/panel/insumos?aviso=Insumo%20actualizado");
}
export async function desactivarInsumo(id: number) {
  await exigirSesion();
  const validado = z.number().int().positive().safeParse(id);
  if (!validado.success) return;
  await db.update(insumos).set({ activo: false }).where(eq(insumos.id, id));
  actualizar();
  redirect("/panel/insumos?aviso=Insumo%20desactivado");
}
export async function guardarCompra(formData: FormData) {
  await exigirSesion();
  const resultado = compraSchema.safeParse(leer(formData));
  if (!resultado.success)
    redirect(
      `/panel/insumos/compras?error=${encodeURIComponent(resultado.error.issues[0].message)}`,
    );
  await db.transaction(async (tx) => {
    await tx.insert(comprasInsumos).values(resultado.data);
    await tx
      .update(insumos)
      .set({ stock: sql`${insumos.stock} + ${resultado.data.cantidad}` })
      .where(eq(insumos.id, resultado.data.insumoId));
  });
  actualizar();
  redirect("/panel/insumos/compras?aviso=Compra%20guardada");
}
export async function borrarCompra(id: number) {
  await exigirSesion();
  const validado = z.number().int().positive().safeParse(id);
  if (!validado.success) return;
  await db.transaction(async (tx) => {
    const compra = await tx
      .select()
      .from(comprasInsumos)
      .where(eq(comprasInsumos.id, id))
      .limit(1);
    if (!compra[0]) return;
    await tx.delete(comprasInsumos).where(eq(comprasInsumos.id, id));
    await tx
      .update(insumos)
      .set({ stock: sql`${insumos.stock} - ${compra[0].cantidad}` })
      .where(eq(insumos.id, compra[0].insumoId));
  });
  actualizar();
  redirect("/panel/insumos/compras?aviso=Compra%20borrada");
}
