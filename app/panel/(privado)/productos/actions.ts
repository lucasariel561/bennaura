"use server";

import { and, asc, eq, inArray, lt, max, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import {
  insumos,
  productoColecciones,
  productos,
  recetaItems,
} from "@/lib/db/schema";
import { reordenarIds } from "@/lib/negocio/listas";
import { slugificar } from "@/lib/negocio/texto";

export type CamposProducto =
  | "nombre"
  | "slug"
  | "tipoId"
  | "descripcion"
  | "loQueTrae"
  | "precioVenta"
  | "margen"
  | "stock"
  | "receta";

export type EstadoProducto = {
  errores?: Partial<Record<CamposProducto, string>>;
};

const esquemaProducto = z.object({
  nombre: z.string().trim().min(1, "Escribí un nombre.").max(160),
  slug: z
    .string()
    .trim()
    .max(160)
    .transform((valor) => slugificar(valor))
    .refine((valor) => valor.length > 0, "Escribí una dirección (slug)."),
  tipoId: z.coerce.number().int().positive("Elegí un tipo."),
  descripcion: z.string().trim().max(5000),
  loQueTrae: z.string().trim().max(5000),
  precioVenta: z.coerce.number().min(0, "El precio no puede ser negativo."),
  margen: z.coerce
    .number()
    .min(0, "El margen va de 0 a 95 %.")
    .max(95, "El margen va de 0 a 95 %."),
  stock: z.coerce.number().int("El stock va sin decimales."),
  visible: z.boolean(),
  sinStock: z.enum(["agotado", "por_encargo"]),
  colecciones: z.array(z.coerce.number().int().positive()),
  receta: z.array(
    z.object({
      insumoId: z.number().int().positive(),
      cantidad: z.number().positive("Cada cantidad de la receta debe ser mayor a cero."),
    }),
  ),
});

function leerReceta(texto: FormDataEntryValue | null): unknown {
  try {
    return JSON.parse(String(texto ?? "[]"));
  } catch {
    return null;
  }
}

function revalidarTodo() {
  // Lo que cambia en un producto se ve en el panel y en varias páginas del sitio.
  revalidatePath("/", "layout");
}

export async function guardarProducto(
  id: number | null,
  _previo: EstadoProducto,
  formData: FormData,
): Promise<EstadoProducto> {
  await exigirSesion();

  const validado = esquemaProducto.safeParse({
    nombre: formData.get("nombre") ?? "",
    slug: formData.get("slug") ?? "",
    tipoId: formData.get("tipoId") ?? "",
    descripcion: formData.get("descripcion") ?? "",
    loQueTrae: formData.get("loQueTrae") ?? "",
    precioVenta: formData.get("precioVenta") ?? "",
    margen: formData.get("margen") ?? "",
    stock: formData.get("stock") ?? "0",
    visible: formData.get("visible") === "on",
    sinStock: formData.get("sinStock") ?? "por_encargo",
    colecciones: formData.getAll("colecciones"),
    receta: leerReceta(formData.get("receta")),
  });

  if (!validado.success) {
    const errores: EstadoProducto["errores"] = {};
    for (const problema of validado.error.issues) {
      const campo = problema.path[0] as CamposProducto;
      errores[campo] ??= problema.message;
    }
    return { errores };
  }

  const datos = validado.data;
  const insumosRepetidos =
    new Set(datos.receta.map((item) => item.insumoId)).size !== datos.receta.length;
  if (insumosRepetidos) {
    return { errores: { receta: "Hay un insumo repetido en la receta." } };
  }

  const mismoSlug = await db
    .select({ id: productos.id })
    .from(productos)
    .where(
      id === null
        ? eq(productos.slug, datos.slug)
        : and(eq(productos.slug, datos.slug), ne(productos.id, id)),
    )
    .limit(1);
  if (mismoSlug[0]) {
    return { errores: { slug: "Ya hay otro producto con esta dirección." } };
  }

  const valores = {
    nombre: datos.nombre,
    slug: datos.slug,
    tipoId: datos.tipoId,
    descripcion: datos.descripcion,
    loQueTrae: datos.loQueTrae,
    precioVenta: datos.precioVenta,
    margenObjetivo: datos.margen / 100,
    stock: datos.stock,
    visible: datos.visible,
    sinStock: datos.sinStock,
  };

  await db.transaction(async (tx) => {
    let productoId = id;
    if (productoId === null) {
      // Los nuevos van al final del catálogo.
      const [{ ultimo }] = await tx
        .select({ ultimo: max(productos.orden) })
        .from(productos)
        .where(eq(productos.activo, true));
      const [resultado] = await tx
        .insert(productos)
        .values({ ...valores, orden: (ultimo ?? -1) + 1 })
        .$returningId();
      productoId = resultado.id;
    } else {
      await tx.update(productos).set(valores).where(eq(productos.id, productoId));
      await tx
        .delete(productoColecciones)
        .where(eq(productoColecciones.productoId, productoId));
      await tx.delete(recetaItems).where(eq(recetaItems.productoId, productoId));
    }

    if (datos.colecciones.length > 0) {
      await tx.insert(productoColecciones).values(
        datos.colecciones.map((coleccionId) => ({
          productoId: productoId!,
          coleccionId,
        })),
      );
    }
    if (datos.receta.length > 0) {
      await tx.insert(recetaItems).values(
        datos.receta.map((item) => ({
          productoId: productoId!,
          insumoId: item.insumoId,
          cantidad: item.cantidad,
        })),
      );
    }
  });

  revalidarTodo();
  redirect("/panel/productos?aviso=Producto%20guardado");
}

// Cambia de lugar un producto con el de al lado en el catálogo.
export async function moverProducto(id: number, hacia: -1 | 1) {
  await exigirSesion();
  const validado = z
    .object({
      id: z.number().int().positive(),
      hacia: z.union([z.literal(-1), z.literal(1)]),
    })
    .safeParse({ id, hacia });
  if (!validado.success) return;

  const lista = await db
    .select({ id: productos.id, orden: productos.orden })
    .from(productos)
    .where(eq(productos.activo, true))
    .orderBy(asc(productos.orden), asc(productos.nombre));
  const nuevoOrden = reordenarIds(
    lista.map((p) => p.id),
    validado.data.id,
    validado.data.hacia,
  );
  if (!nuevoOrden) return;

  await db.transaction(async (tx) => {
    for (const [orden, productoId] of nuevoOrden.entries()) {
      // Solo se escriben los que cambian de lugar.
      if (lista.find((p) => p.id === productoId)?.orden === orden) continue;
      await tx.update(productos).set({ orden }).where(eq(productos.id, productoId));
    }
  });

  revalidarTodo();
}

export async function desactivarProducto(id: number) {
  await exigirSesion();
  const validado = z.number().int().positive().safeParse(id);
  if (!validado.success) return;

  // No se borra: sus ventas viejas siguen mostrando el nombre.
  await db
    .update(productos)
    .set({ activo: false, visible: false })
    .where(eq(productos.id, id));

  revalidarTodo();
  redirect("/panel/productos?aviso=Producto%20desactivado");
}

export async function registrarProduccion(id: number, formData: FormData) {
  await exigirSesion();
  const validado = z
    .object({
      id: z.number().int().positive(),
      unidades: z.coerce
        .number()
        .int("Las unidades van sin decimales.")
        .positive("Escribí cuántas unidades hiciste."),
    })
    .safeParse({ id, unidades: formData.get("unidades") });

  if (!validado.success) {
    const mensaje = validado.error.issues[0].message;
    redirect(`/panel/productos/${id}?error=${encodeURIComponent(mensaje)}`);
  }
  const { unidades } = validado.data;

  const receta = await db
    .select({ insumoId: recetaItems.insumoId, cantidad: recetaItems.cantidad })
    .from(recetaItems)
    .where(eq(recetaItems.productoId, id));

  await db.transaction(async (tx) => {
    await tx
      .update(productos)
      .set({ stock: sql`${productos.stock} + ${unidades}` })
      .where(eq(productos.id, id));

    for (const item of receta) {
      await tx
        .update(insumos)
        .set({ stock: sql`${insumos.stock} - ${item.cantidad * unidades}` })
        .where(eq(insumos.id, item.insumoId));
    }
  });

  const negativos =
    receta.length === 0
      ? []
      : await db
          .select({ nombre: insumos.nombre })
          .from(insumos)
          .where(
            and(
              inArray(
                insumos.id,
                receta.map((item) => item.insumoId),
              ),
              lt(insumos.stock, 0),
            ),
          );

  let aviso = `Se sumaron ${unidades} unidades al stock.`;
  if (negativos.length > 0) {
    aviso += ` Ojo: quedó stock negativo de ${negativos.map((n) => n.nombre).join(", ")}.`;
  }

  revalidarTodo();
  redirect(`/panel/productos/${id}?aviso=${encodeURIComponent(aviso)}`);
}
