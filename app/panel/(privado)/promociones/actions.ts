"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import { promocionProductos, promociones } from "@/lib/db/schema";

export type ValoresPromo = {
  titulo: string;
  descripcion: string;
  tipo: "combo" | "descuento";
  precio: string;
  porcentaje: string;
  desde: string;
  hasta: string;
  activa: boolean;
  productos: number[];
};

export type EstadoPromo = { error?: string; valores?: ValoresPromo };

const esquemaPromo = z
  .object({
    titulo: z.string().trim().min(1, "Escribí un título.").max(160),
    descripcion: z.string().trim().max(2000),
    tipo: z.enum(["combo", "descuento"]),
    precio: z.coerce.number().min(0),
    porcentaje: z.coerce
      .number()
      .min(0)
      .max(90, "El descuento va de 1 a 90 %."),
    desde: z.string().date("Elegí la fecha de inicio."),
    hasta: z.string().date("Elegí la fecha de fin."),
    activa: z.boolean(),
    productos: z
      .array(z.coerce.number().int().positive())
      .min(1, "Elegí al menos un producto."),
  })
  .refine(
    (d) => d.hasta >= d.desde,
    "La fecha de fin no puede ser anterior al inicio.",
  )
  .refine(
    (d) => d.tipo !== "combo" || d.precio > 0,
    "Poné el precio del combo.",
  )
  .refine(
    (d) => d.tipo !== "descuento" || d.porcentaje > 0,
    "Poné el porcentaje de descuento.",
  );

export async function guardarPromo(
  id: number | null,
  _previo: EstadoPromo,
  formData: FormData,
): Promise<EstadoPromo> {
  await exigirSesion();

  const valores: ValoresPromo = {
    titulo: String(formData.get("titulo") ?? ""),
    descripcion: String(formData.get("descripcion") ?? ""),
    tipo: formData.get("tipo") === "descuento" ? "descuento" : "combo",
    precio: String(formData.get("precio") ?? ""),
    porcentaje: String(formData.get("porcentaje") ?? ""),
    desde: String(formData.get("desde") ?? ""),
    hasta: String(formData.get("hasta") ?? ""),
    activa: formData.get("activa") === "on",
    productos: formData.getAll("productos").map(Number),
  };

  const validado = esquemaPromo.safeParse({
    ...valores,
    precio: valores.precio || "0",
    porcentaje: valores.porcentaje || "0",
  });
  if (!validado.success) {
    return { error: validado.error.issues[0].message, valores };
  }

  const datos = validado.data;
  const fila = {
    titulo: datos.titulo,
    descripcion: datos.descripcion,
    tipo: datos.tipo,
    precio: datos.tipo === "combo" ? datos.precio : null,
    porcentaje: datos.tipo === "descuento" ? datos.porcentaje : null,
    desde: datos.desde,
    hasta: datos.hasta,
    activa: datos.activa,
  };

  await db.transaction(async (tx) => {
    let promoId = id;
    if (promoId === null) {
      const [nueva] = await tx.insert(promociones).values(fila).$returningId();
      promoId = nueva.id;
    } else {
      await tx.update(promociones).set(fila).where(eq(promociones.id, promoId));
      await tx
        .delete(promocionProductos)
        .where(eq(promocionProductos.promocionId, promoId));
    }
    await tx
      .insert(promocionProductos)
      .values(
        datos.productos.map((productoId) => ({
          promocionId: promoId!,
          productoId,
        })),
      );
  });

  revalidatePath("/", "layout");
  redirect("/panel/promociones?aviso=Promoci%C3%B3n%20guardada");
}
