"use server";

import { eq, inArray, max, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirSesion } from "@/lib/auth/sesion";
import { db } from "@/lib/db";
import {
  clientes,
  comprasInsumos,
  type EstadoVenta,
  insumos,
  productos,
  promociones,
  recetaItems,
  ventaItems,
  ventas,
} from "@/lib/db/schema";
import { costosPorUnidad, type ItemReceta } from "@/lib/negocio/costos";
import { promoVigente } from "@/lib/negocio/promos";
import {
  agruparCantidadesPorProducto,
  calcularCostoCongelado,
  deltaStockAlBorrar,
  deltaStockAlCrear,
  deltaStockPorCambioEstado,
  siguienteEstadoVenta,
  validarNuevaVenta,
} from "@/lib/negocio/ventas";
import { conReintento, esErrorDuplicado } from "@/lib/ventas/numero";

export type EstadoNuevaVenta = {
  error?: string;
};

const esquemaId = z.number().int().positive();
const esquemaCambioEstado = z.object({
  ventaId: esquemaId,
  nuevoEstado: z.enum([
    "pendiente",
    "pago_recibido",
    "enviado",
    "entregado",
    "cancelado",
  ]),
});

function leerLineas(crudo: FormDataEntryValue | null): unknown {
  try {
    return JSON.parse(String(crudo ?? "[]"));
  } catch {
    return null;
  }
}

function revalidarTodo() {
  // Las ventas mueven el stock de productos (visible en el catálogo) y los números del panel.
  revalidatePath("/", "layout");
}

export async function crearVenta(
  _previo: EstadoNuevaVenta,
  formData: FormData,
): Promise<EstadoNuevaVenta> {
  await exigirSesion();

  const validado = validarNuevaVenta({
    fecha: String(formData.get("fecha") ?? ""),
    modoCliente: String(formData.get("modoCliente") ?? "existente"),
    clienteId: String(formData.get("clienteId") ?? ""),
    clienteNombre: String(formData.get("clienteNombre") ?? ""),
    clienteTelefono: String(formData.get("clienteTelefono") ?? ""),
    medioPagoId: String(formData.get("medioPagoId") ?? ""),
    zonaEntregaId: String(formData.get("zonaEntregaId") ?? ""),
    promocionId: String(formData.get("promocionId") ?? ""),
    estado: String(formData.get("estado") ?? "pendiente"),
    notas: String(formData.get("notas") ?? ""),
    lineas: leerLineas(formData.get("lineas")),
  });

  if (!validado.ok) {
    return { error: validado.error };
  }

  const datos = validado.datos;
  const idsProductos = [...new Set(datos.lineas.map((l) => l.productoId))];

  const [productosExistentes, filasReceta, filasCompras] = await Promise.all([
    db
      .select({ id: productos.id })
      .from(productos)
      .where(inArray(productos.id, idsProductos)),
    db
      .select({
        productoId: recetaItems.productoId,
        insumoId: recetaItems.insumoId,
        nombre: insumos.nombre,
        cantidad: recetaItems.cantidad,
      })
      .from(recetaItems)
      .innerJoin(insumos, eq(recetaItems.insumoId, insumos.id))
      .where(inArray(recetaItems.productoId, idsProductos)),
    db.select().from(comprasInsumos),
  ]);

  if (productosExistentes.length !== idsProductos.length) {
    return { error: "Uno de los productos elegidos ya no existe." };
  }

  if (datos.promocionId !== null) {
    const [promo] = await db
      .select()
      .from(promociones)
      .where(eq(promociones.id, datos.promocionId))
      .limit(1);
    if (!promo || !promoVigente({ ...promo, productoIds: [] })) {
      return {
        error: "La promoción elegida ya no está vigente. Sacala o elegí otra.",
      };
    }
  }

  const costosInsumos = costosPorUnidad(filasCompras);
  const recetasPorProducto = new Map<number, ItemReceta[]>();
  for (const fila of filasReceta) {
    const actual = recetasPorProducto.get(fila.productoId) ?? [];
    actual.push({
      insumoId: fila.insumoId,
      nombre: fila.nombre,
      cantidad: fila.cantidad,
    });
    recetasPorProducto.set(fila.productoId, actual);
  }

  const costoCongeladoPorProducto = new Map<number, number | null>();
  for (const productoId of idsProductos) {
    costoCongeladoPorProducto.set(
      productoId,
      calcularCostoCongelado(
        recetasPorProducto.get(productoId) ?? [],
        costosInsumos,
      ),
    );
  }

  const creada = await conReintento(
    async () =>
      db.transaction(async (tx) => {
        let clienteId = datos.clienteId;
        if (datos.clienteNuevo) {
          const [nuevoCliente] = await tx
            .insert(clientes)
            .values({
              nombre: datos.clienteNuevo.nombre,
              telefono: datos.clienteNuevo.telefono,
              notas: null,
              activo: true,
            })
            .$returningId();
          clienteId = nuevoCliente.id;
        }

        const [{ maximo }] = await tx
          .select({ maximo: max(ventas.nPedido) })
          .from(ventas);
        const nPedido = (Number(maximo) || 0) + 1;

        const [nuevaVenta] = await tx
          .insert(ventas)
          .values({
            nPedido,
            fecha: datos.fecha,
            clienteId,
            medioPagoId: datos.medioPagoId,
            zonaEntregaId: datos.zonaEntregaId,
            promocionId: datos.promocionId,
            estado: datos.estado,
            notas: datos.notas,
          })
          .$returningId();

        await tx.insert(ventaItems).values(
          datos.lineas.map((linea) => ({
            ventaId: nuevaVenta.id,
            productoId: linea.productoId,
            productoTexto: null,
            aromaId: linea.aromaId,
            cantidad: linea.cantidad,
            precioUnitario: linea.precioUnitario,
            costoUnitario:
              costoCongeladoPorProducto.get(linea.productoId) ?? null,
            costoDerivado: false,
          })),
        );

        const delta = deltaStockAlCrear(datos.estado);
        if (delta !== 0) {
          const cantidades = agruparCantidadesPorProducto(datos.lineas);
          for (const [productoId, cantidad] of cantidades.entries()) {
            await tx
              .update(productos)
              .set({
                stock: sql`${productos.stock} + ${delta * cantidad}`,
              })
              .where(eq(productos.id, productoId));
          }
        }

        return { id: nuevaVenta.id, nPedido };
      }),
    esErrorDuplicado,
    3,
  );

  revalidarTodo();
  const codigo = String(creada.nPedido).padStart(3, "0");
  redirect(
    `/panel/ventas?aviso=${encodeURIComponent(`Pedido #${codigo} guardado`)}`,
  );
}

// La fila se bloquea al leerla: si cambian la venta desde dos pestañas, el stock se mueve una sola vez.
async function aplicarCambioDeEstado(
  ventaId: number,
  nuevoEstado: EstadoVenta,
) {
  await db.transaction(async (tx) => {
    const [actual] = await tx
      .select({ id: ventas.id, estado: ventas.estado })
      .from(ventas)
      .where(eq(ventas.id, ventaId))
      .limit(1)
      .for("update");

    if (!actual || actual.estado === nuevoEstado) {
      return;
    }

    await tx
      .update(ventas)
      .set({ estado: nuevoEstado })
      .where(eq(ventas.id, ventaId));

    const delta = deltaStockPorCambioEstado(actual.estado, nuevoEstado);
    if (delta !== 0) {
      const items = await tx
        .select({
          productoId: ventaItems.productoId,
          cantidad: ventaItems.cantidad,
        })
        .from(ventaItems)
        .where(eq(ventaItems.ventaId, ventaId));

      const cantidades = agruparCantidadesPorProducto(items);
      for (const [productoId, cantidad] of cantidades.entries()) {
        await tx
          .update(productos)
          .set({
            stock: sql`${productos.stock} + ${delta * cantidad}`,
          })
          .where(eq(productos.id, productoId));
      }
    }
  });
}

export async function avanzarEstadoVenta(ventaId: number) {
  await exigirSesion();

  const idValidado = esquemaId.safeParse(ventaId);
  if (!idValidado.success) {
    return;
  }

  const [actual] = await db
    .select({ estado: ventas.estado })
    .from(ventas)
    .where(eq(ventas.id, idValidado.data))
    .limit(1);
  if (!actual) {
    return;
  }

  const siguiente = siguienteEstadoVenta(actual.estado);
  if (!siguiente) {
    return;
  }

  await aplicarCambioDeEstado(idValidado.data, siguiente);
  revalidarTodo();
}

export async function cambiarEstadoVenta(
  ventaId: number,
  nuevoEstado: EstadoVenta,
) {
  await exigirSesion();

  const validado = esquemaCambioEstado.safeParse({ ventaId, nuevoEstado });
  if (!validado.success) {
    return;
  }

  await aplicarCambioDeEstado(
    validado.data.ventaId,
    validado.data.nuevoEstado,
  );
  revalidarTodo();
}

export async function borrarVenta(ventaId: number) {
  await exigirSesion();

  const idValidado = esquemaId.safeParse(ventaId);
  if (!idValidado.success) {
    return;
  }

  await db.transaction(async (tx) => {
    const [actual] = await tx
      .select({ id: ventas.id, estado: ventas.estado })
      .from(ventas)
      .where(eq(ventas.id, idValidado.data))
      .limit(1)
      .for("update");
    if (!actual) {
      return;
    }

    const delta = deltaStockAlBorrar(actual.estado);
    if (delta !== 0) {
      const items = await tx
        .select({
          productoId: ventaItems.productoId,
          cantidad: ventaItems.cantidad,
        })
        .from(ventaItems)
        .where(eq(ventaItems.ventaId, idValidado.data));

      const cantidades = agruparCantidadesPorProducto(items);
      for (const [productoId, cantidad] of cantidades.entries()) {
        await tx
          .update(productos)
          .set({
            stock: sql`${productos.stock} + ${delta * cantidad}`,
          })
          .where(eq(productos.id, productoId));
      }
    }

    await tx.delete(ventas).where(eq(ventas.id, idValidado.data));
  });

  revalidarTodo();
  redirect("/panel/ventas?aviso=Venta%20borrada");
}
