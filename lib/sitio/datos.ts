// Consultas de solo lectura del sitio público.
// Solo devuelven datos activos o visibles, y nunca costos ni recetas.
import { and, asc, eq, gte, inArray, lte, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  ajustes,
  aromas,
  colecciones,
  fotos,
  mediosPago,
  productoColecciones,
  productos,
  promocionProductos,
  promociones,
  tipos,
  zonasEntrega,
} from "@/lib/db/schema";
import { hoyMendoza } from "@/lib/negocio/dinero";

export type ProductoSitio = {
  id: number;
  nombre: string;
  slug: string;
  tipoId: number;
  tipo: string;
  descripcion: string;
  loQueTrae: string;
  precioVenta: number;
  stock: number;
  sinStock: "agotado" | "por_encargo";
  fotos: { url: string; alt: string }[];
  colecciones: string[];
};

export async function getAjustes(): Promise<Record<string, string>> {
  const filas = await db.select().from(ajustes);
  return Object.fromEntries(filas.map((fila) => [fila.clave, fila.valor]));
}

export async function getTipos() {
  return db
    .select({ id: tipos.id, nombre: tipos.nombre, slug: tipos.slug })
    .from(tipos)
    .where(eq(tipos.activo, true))
    .orderBy(asc(tipos.orden), asc(tipos.nombre));
}

export async function getAromas() {
  return db
    .select({
      id: aromas.id,
      nombre: aromas.nombre,
      color: aromas.color,
      personalidad: aromas.personalidad,
    })
    .from(aromas)
    .where(eq(aromas.activo, true))
    .orderBy(asc(aromas.orden), asc(aromas.nombre));
}

export async function getColeccionesVisibles() {
  return db
    .select({
      id: colecciones.id,
      nombre: colecciones.nombre,
      slug: colecciones.slug,
    })
    .from(colecciones)
    .where(eq(colecciones.visible, true))
    .orderBy(asc(colecciones.orden), asc(colecciones.nombre));
}

const condicionVisible = and(
  eq(productos.activo, true),
  eq(productos.visible, true),
  eq(tipos.activo, true),
);

// Trae productos visibles con sus fotos y colecciones (visibles), en tres consultas.
export async function getProductos(
  filtro: {
    tipoId?: number;
    coleccionId?: number;
    excluirId?: number;
    limite?: number;
  } = {},
): Promise<ProductoSitio[]> {
  const condiciones = [condicionVisible];
  if (filtro.tipoId) condiciones.push(eq(productos.tipoId, filtro.tipoId));
  if (filtro.excluirId) condiciones.push(ne(productos.id, filtro.excluirId));
  if (filtro.coleccionId) {
    const enColeccion = db
      .select({ id: productoColecciones.productoId })
      .from(productoColecciones)
      .where(eq(productoColecciones.coleccionId, filtro.coleccionId));
    condiciones.push(inArray(productos.id, enColeccion));
  }

  let consulta = db
    .select({
      id: productos.id,
      nombre: productos.nombre,
      slug: productos.slug,
      tipoId: productos.tipoId,
      tipo: tipos.nombre,
      descripcion: productos.descripcion,
      loQueTrae: productos.loQueTrae,
      precioVenta: productos.precioVenta,
      stock: productos.stock,
      sinStock: productos.sinStock,
    })
    .from(productos)
    .innerJoin(tipos, eq(productos.tipoId, tipos.id))
    .where(and(...condiciones))
    .orderBy(asc(productos.orden), asc(productos.nombre))
    .$dynamic();
  if (filtro.limite) consulta = consulta.limit(filtro.limite);

  const filas = await consulta;
  return completar(filas);
}

export async function getProductoPorSlug(
  slug: string,
): Promise<ProductoSitio | null> {
  const filas = await db
    .select({
      id: productos.id,
      nombre: productos.nombre,
      slug: productos.slug,
      tipoId: productos.tipoId,
      tipo: tipos.nombre,
      descripcion: productos.descripcion,
      loQueTrae: productos.loQueTrae,
      precioVenta: productos.precioVenta,
      stock: productos.stock,
      sinStock: productos.sinStock,
    })
    .from(productos)
    .innerJoin(tipos, eq(productos.tipoId, tipos.id))
    .where(and(condicionVisible, eq(productos.slug, slug)))
    .limit(1);

  const [producto] = await completar(filas);
  return producto ?? null;
}

async function completar(
  filas: Omit<ProductoSitio, "fotos" | "colecciones">[],
): Promise<ProductoSitio[]> {
  if (filas.length === 0) return [];
  const ids = filas.map((fila) => fila.id);

  const [listaFotos, listaColecciones] = await Promise.all([
    db
      .select({ productoId: fotos.productoId, url: fotos.url, alt: fotos.alt })
      .from(fotos)
      .where(inArray(fotos.productoId, ids))
      .orderBy(asc(fotos.orden), asc(fotos.id)),
    db
      .select({
        productoId: productoColecciones.productoId,
        nombre: colecciones.nombre,
      })
      .from(productoColecciones)
      .innerJoin(
        colecciones,
        eq(productoColecciones.coleccionId, colecciones.id),
      )
      .where(
        and(
          inArray(productoColecciones.productoId, ids),
          eq(colecciones.visible, true),
        ),
      )
      .orderBy(asc(colecciones.orden)),
  ]);

  return filas.map((fila) => ({
    ...fila,
    fotos: listaFotos
      .filter((foto) => foto.productoId === fila.id)
      .map((foto) => ({ url: foto.url, alt: foto.alt })),
    colecciones: listaColecciones
      .filter((c) => c.productoId === fila.id)
      .map((c) => c.nombre),
  }));
}

export async function getMediosPago() {
  return db
    .select({ nombre: mediosPago.nombre })
    .from(mediosPago)
    .where(eq(mediosPago.activo, true))
    .orderBy(asc(mediosPago.orden), asc(mediosPago.nombre));
}

export async function getZonasEntrega() {
  return db
    .select({ nombre: zonasEntrega.nombre, costo: zonasEntrega.costo })
    .from(zonasEntrega)
    .where(eq(zonasEntrega.activo, true))
    .orderBy(asc(zonasEntrega.orden), asc(zonasEntrega.nombre));
}

// Colecciones visibles con sus fotos: primero las propias y, si faltan, las de sus productos.
export async function getColeccionesConFotos() {
  const lista = await db
    .select({
      id: colecciones.id,
      nombre: colecciones.nombre,
      slug: colecciones.slug,
      descripcion: colecciones.descripcion,
    })
    .from(colecciones)
    .where(eq(colecciones.visible, true))
    .orderBy(asc(colecciones.orden), asc(colecciones.nombre));
  if (lista.length === 0) return [];

  const ids = lista.map((c) => c.id);
  const [propias, productosDeColeccion] = await Promise.all([
    db
      .select({
        coleccionId: fotos.coleccionId,
        url: fotos.url,
        alt: fotos.alt,
      })
      .from(fotos)
      .where(inArray(fotos.coleccionId, ids))
      .orderBy(asc(fotos.orden), asc(fotos.id)),
    db
      .select({
        coleccionId: productoColecciones.coleccionId,
        productoId: productos.id,
      })
      .from(productoColecciones)
      .innerJoin(productos, eq(productoColecciones.productoId, productos.id))
      .where(
        and(
          inArray(productoColecciones.coleccionId, ids),
          eq(productos.activo, true),
          eq(productos.visible, true),
        ),
      ),
  ]);

  const idsProductos = [
    ...new Set(productosDeColeccion.map((p) => p.productoId)),
  ];
  const fotosProductos =
    idsProductos.length === 0
      ? []
      : await db
          .select({
            productoId: fotos.productoId,
            url: fotos.url,
            alt: fotos.alt,
          })
          .from(fotos)
          .where(inArray(fotos.productoId, idsProductos))
          .orderBy(asc(fotos.orden), asc(fotos.id));

  return lista.map((coleccion) => {
    const suyos = productosDeColeccion
      .filter((p) => p.coleccionId === coleccion.id)
      .map((p) => p.productoId);
    const fotosColeccion = [
      ...propias.filter((f) => f.coleccionId === coleccion.id),
      ...fotosProductos.filter(
        (f) => f.productoId !== null && suyos.includes(f.productoId),
      ),
    ]
      .map((f) => ({ url: f.url, alt: f.alt }))
      .slice(0, 3);
    return { ...coleccion, cantidad: suyos.length, fotos: fotosColeccion };
  });
}

export async function getColeccionPorSlug(slug: string) {
  const filas = await db
    .select({
      id: colecciones.id,
      nombre: colecciones.nombre,
      descripcion: colecciones.descripcion,
    })
    .from(colecciones)
    .where(and(eq(colecciones.slug, slug), eq(colecciones.visible, true)))
    .limit(1);
  return filas[0] ?? null;
}

// Promos activas cuya vigencia incluye hoy en Mendoza, con sus productos visibles.
export async function getPromosVigentes() {
  const hoy = hoyMendoza();
  const lista = await db
    .select()
    .from(promociones)
    .where(
      and(
        eq(promociones.activa, true),
        lte(promociones.desde, hoy),
        gte(promociones.hasta, hoy),
      ),
    )
    .orderBy(asc(promociones.hasta), asc(promociones.id));
  if (lista.length === 0) return [];

  const relaciones = await db
    .select({
      promocionId: promocionProductos.promocionId,
      productoId: promocionProductos.productoId,
    })
    .from(promocionProductos)
    .where(
      inArray(
        promocionProductos.promocionId,
        lista.map((p) => p.id),
      ),
    );
  const productosPromo = await getProductosPorIds([
    ...new Set(relaciones.map((r) => r.productoId)),
  ]);

  return lista.map((promo) => ({
    ...promo,
    productos: productosPromo.filter((p) =>
      relaciones.some(
        (r) => r.promocionId === promo.id && r.productoId === p.id,
      ),
    ),
  }));
}

async function getProductosPorIds(ids: number[]): Promise<ProductoSitio[]> {
  if (ids.length === 0) return [];
  const filas = await db
    .select({
      id: productos.id,
      nombre: productos.nombre,
      slug: productos.slug,
      tipoId: productos.tipoId,
      tipo: tipos.nombre,
      descripcion: productos.descripcion,
      loQueTrae: productos.loQueTrae,
      precioVenta: productos.precioVenta,
      stock: productos.stock,
      sinStock: productos.sinStock,
    })
    .from(productos)
    .innerJoin(tipos, eq(productos.tipoId, tipos.id))
    .where(and(condicionVisible, inArray(productos.id, ids)));
  return completar(filas);
}
