"use server";

import { and, asc, eq, gte, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import {
  productoColecciones,
  productos,
  promocionProductos,
  promociones,
} from "@/lib/db/schema";
import {
  type AlcanceAumento,
  armarVistaPreviaAumento,
  calcularPrecioAumentado,
  preciosCoincidenConVistaPrevia,
  type RedondeoAumento,
  validarParametrosAumento,
  type VistaPreviaAumento,
} from "@/lib/negocio/aumento";
import { hoyMendoza } from "@/lib/negocio/dinero";

export type ComboAfectado = {
  id: number;
  titulo: string;
  precio: number | null;
};

export type PrecioVisto = {
  id: number;
  precioActual: number;
};

export type ResultadoVistaPrevia =
  | {
      ok: true;
      vista: VistaPreviaAumento;
      combosAfectados: ComboAfectado[];
      preciosVistos: PrecioVisto[];
      porcentaje: number;
      redondeo: RedondeoAumento;
    }
  | {
      ok: false;
      error: string;
    };

export type ResultadoAplicarAumento = {
  error?: string;
  desactualizada?: boolean;
};

const esquemaPreciosVistos = z.array(
  z.object({
    id: z.number().int().positive(),
    precioActual: z.number().min(0),
  }),
);

function condicionAlcance(alcance: AlcanceAumento) {
  if (alcance.tipo === "tipo") {
    return and(eq(productos.activo, true), eq(productos.tipoId, alcance.id));
  }
  if (alcance.tipo === "coleccion") {
    const enColeccion = db
      .select({ id: productoColecciones.productoId })
      .from(productoColecciones)
      .where(eq(productoColecciones.coleccionId, alcance.id));
    return and(eq(productos.activo, true), inArray(productos.id, enColeccion));
  }
  return eq(productos.activo, true);
}

async function buscarCombosActivos(
  idsProductos: number[],
): Promise<ComboAfectado[]> {
  if (idsProductos.length === 0) {
    return [];
  }
  return db
    .selectDistinct({
      id: promociones.id,
      titulo: promociones.titulo,
      precio: promociones.precio,
    })
    .from(promociones)
    .innerJoin(
      promocionProductos,
      eq(promocionProductos.promocionId, promociones.id),
    )
    .where(
      and(
        eq(promociones.activa, true),
        eq(promociones.tipo, "combo"),
        gte(promociones.hasta, hoyMendoza()),
        inArray(promocionProductos.productoId, idsProductos),
      ),
    )
    .orderBy(asc(promociones.titulo));
}

export async function previsualizarAumento(entrada: {
  alcanceTipo: string;
  alcanceId: string;
  porcentaje: string;
  redondeo: string;
}): Promise<ResultadoVistaPrevia> {
  await exigirSesion();

  const validado = validarParametrosAumento(entrada);
  if (!validado.ok) {
    return { ok: false, error: validado.error };
  }

  const { alcance, porcentaje, redondeo } = validado.datos;
  const filas = await db
    .select({
      id: productos.id,
      nombre: productos.nombre,
      precioVenta: productos.precioVenta,
    })
    .from(productos)
    .where(condicionAlcance(alcance))
    .orderBy(asc(productos.nombre), asc(productos.id));

  const vista = armarVistaPreviaAumento(filas, porcentaje, redondeo);
  const idsConCambio = vista.conPrecio
    .filter((item) => item.diferencia > 0)
    .map((item) => item.id);
  const combosAfectados = await buscarCombosActivos(idsConCambio);

  return {
    ok: true,
    vista,
    combosAfectados,
    preciosVistos: filas.map((fila) => ({
      id: fila.id,
      precioActual: fila.precioVenta,
    })),
    porcentaje,
    redondeo,
  };
}

export async function aplicarAumento(entrada: {
  alcanceTipo: string;
  alcanceId: string;
  porcentaje: string;
  redondeo: string;
  preciosVistos: PrecioVisto[];
}): Promise<ResultadoAplicarAumento> {
  await exigirSesion();

  const validado = validarParametrosAumento(entrada);
  if (!validado.ok) {
    return { error: validado.error };
  }

  const vistosValidados = esquemaPreciosVistos.safeParse(entrada.preciosVistos);
  if (!vistosValidados.success) {
    return {
      error: "Volvé a ver la vista previa antes de aplicar el aumento.",
      desactualizada: true,
    };
  }

  const { alcance, porcentaje, redondeo } = validado.datos;
  const vistos = vistosValidados.data;

  const resultado = await db.transaction(async (tx) => {
    const condicion =
      alcance.tipo === "tipo"
        ? and(eq(productos.activo, true), eq(productos.tipoId, alcance.id))
        : alcance.tipo === "coleccion"
          ? and(
              eq(productos.activo, true),
              inArray(
                productos.id,
                tx
                  .select({ id: productoColecciones.productoId })
                  .from(productoColecciones)
                  .where(eq(productoColecciones.coleccionId, alcance.id)),
              ),
            )
          : eq(productos.activo, true);

    const actuales = await tx
      .select({
        id: productos.id,
        precioVenta: productos.precioVenta,
      })
      .from(productos)
      .where(condicion)
      .orderBy(asc(productos.id))
      .for("update");

    if (!preciosCoincidenConVistaPrevia(actuales, vistos)) {
      return {
        ok: false as const,
        desactualizada: true,
        error:
          "Los productos o sus precios cambiaron desde que viste la vista previa. Volvé a generarla antes de aplicar.",
      };
    }

    const idsActualizados: number[] = [];
    for (const producto of actuales) {
      if (producto.precioVenta <= 0) {
        continue;
      }
      const precioNuevo = calcularPrecioAumentado(
        producto.precioVenta,
        porcentaje,
        redondeo,
      );
      if (precioNuevo === producto.precioVenta) {
        continue;
      }
      await tx
        .update(productos)
        .set({ precioVenta: precioNuevo })
        .where(eq(productos.id, producto.id));
      idsActualizados.push(producto.id);
    }

    if (idsActualizados.length === 0) {
      return {
        ok: false as const,
        desactualizada: false,
        error: "No hubo precios para actualizar en este alcance.",
      };
    }

    return {
      ok: true as const,
      idsActualizados,
    };
  });

  if (!resultado.ok) {
    return {
      error: resultado.error,
      desactualizada: resultado.desactualizada,
    };
  }

  const combos = await buscarCombosActivos(resultado.idsActualizados);
  revalidatePath("/", "layout");

  const cantidad = resultado.idsActualizados.length;
  let aviso =
    cantidad === 1
      ? "Se actualizó el precio de 1 producto."
      : `Se actualizaron los precios de ${cantidad} productos.`;
  if (combos.length > 0) {
    aviso += ` Revisá estos combos activos: ${combos.map((c) => c.titulo).join(", ")}.`;
  }

  redirect(`/panel/productos?aviso=${encodeURIComponent(aviso)}`);
}
