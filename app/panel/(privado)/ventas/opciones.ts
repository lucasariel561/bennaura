import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  aromas,
  clientes,
  comprasInsumos,
  insumos,
  mediosPago,
  productos,
  promocionProductos,
  promociones,
  recetaItems,
  zonasEntrega,
} from "@/lib/db/schema";
import { costosPorUnidad, type ItemReceta } from "@/lib/negocio/costos";
import { hoyMendoza } from "@/lib/negocio/dinero";
import { type Promo, promoVigente } from "@/lib/negocio/promos";
import { calcularCostoCongelado } from "@/lib/negocio/ventas";

export type ProductoOpcionVenta = {
  id: number;
  nombre: string;
  precioVenta: number;
  stock: number;
  costoUnitario: number | null;
};

export type PromoOpcionVenta = Promo & {
  titulo: string;
};

export async function cargarOpcionesNuevaVenta() {
  const hoy = hoyMendoza();

  const [
    listaProductos,
    listaRecetas,
    listaCompras,
    listaAromas,
    listaClientes,
    listaMedios,
    listaZonas,
    listaPromos,
  ] = await Promise.all([
    db
      .select({
        id: productos.id,
        nombre: productos.nombre,
        precioVenta: productos.precioVenta,
        stock: productos.stock,
      })
      .from(productos)
      .where(eq(productos.activo, true))
      .orderBy(asc(productos.nombre)),
    db
      .select({
        productoId: recetaItems.productoId,
        insumoId: recetaItems.insumoId,
        nombre: insumos.nombre,
        cantidad: recetaItems.cantidad,
      })
      .from(recetaItems)
      .innerJoin(insumos, eq(recetaItems.insumoId, insumos.id)),
    db.select().from(comprasInsumos),
    db
      .select({ id: aromas.id, nombre: aromas.nombre })
      .from(aromas)
      .where(eq(aromas.activo, true))
      .orderBy(asc(aromas.orden), asc(aromas.nombre)),
    db
      .select({
        id: clientes.id,
        nombre: clientes.nombre,
        telefono: clientes.telefono,
      })
      .from(clientes)
      .where(eq(clientes.activo, true))
      .orderBy(asc(clientes.nombre), asc(clientes.id)),
    db
      .select({ id: mediosPago.id, nombre: mediosPago.nombre })
      .from(mediosPago)
      .where(eq(mediosPago.activo, true))
      .orderBy(asc(mediosPago.orden), asc(mediosPago.nombre)),
    db
      .select({
        id: zonasEntrega.id,
        nombre: zonasEntrega.nombre,
        costo: zonasEntrega.costo,
      })
      .from(zonasEntrega)
      .where(eq(zonasEntrega.activo, true))
      .orderBy(asc(zonasEntrega.orden), asc(zonasEntrega.nombre)),
    db
      .select()
      .from(promociones)
      .where(eq(promociones.activa, true))
      .orderBy(asc(promociones.hasta), asc(promociones.id)),
  ]);

  const costosInsumos = costosPorUnidad(listaCompras);
  const recetasPorProducto = new Map<number, ItemReceta[]>();
  for (const item of listaRecetas) {
    const actual = recetasPorProducto.get(item.productoId) ?? [];
    actual.push({
      insumoId: item.insumoId,
      nombre: item.nombre,
      cantidad: item.cantidad,
    });
    recetasPorProducto.set(item.productoId, actual);
  }

  const productosConCosto: ProductoOpcionVenta[] = listaProductos.map(
    (producto) => ({
      ...producto,
      costoUnitario: calcularCostoCongelado(
        recetasPorProducto.get(producto.id) ?? [],
        costosInsumos,
      ),
    }),
  );

  const relacionesPromo =
    listaPromos.length === 0
      ? []
      : await db
          .select({
            promocionId: promocionProductos.promocionId,
            productoId: promocionProductos.productoId,
          })
          .from(promocionProductos)
          .where(
            inArray(
              promocionProductos.promocionId,
              listaPromos.map((p) => p.id),
            ),
          );

  const promosVigentes: PromoOpcionVenta[] = listaPromos
    .map((promo) => ({
      id: promo.id,
      titulo: promo.titulo,
      tipo: promo.tipo,
      precio: promo.precio,
      porcentaje: promo.porcentaje,
      desde: promo.desde,
      hasta: promo.hasta,
      activa: promo.activa,
      productoIds: relacionesPromo
        .filter((r) => r.promocionId === promo.id)
        .map((r) => r.productoId),
    }))
    .filter((promo) => promoVigente(promo, hoy));

  return {
    hoy,
    productos: productosConCosto,
    aromas: listaAromas,
    clientes: listaClientes,
    mediosPago: listaMedios,
    zonasEntrega: listaZonas,
    promociones: promosVigentes,
  };
}
