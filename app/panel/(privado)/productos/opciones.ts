import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { colecciones, comprasInsumos, insumos, tipos } from "@/lib/db/schema";
import { costosPorUnidad } from "@/lib/negocio/costos";

// Lo que necesita el formulario de producto: listas para elegir y el costo de cada insumo.
export async function cargarOpciones() {
  const [listaTipos, listaColecciones, listaInsumos, compras] = await Promise.all([
    db
      .select({ id: tipos.id, nombre: tipos.nombre, activo: tipos.activo })
      .from(tipos)
      .orderBy(asc(tipos.orden), asc(tipos.nombre)),
    db
      .select({ id: colecciones.id, nombre: colecciones.nombre })
      .from(colecciones)
      .orderBy(asc(colecciones.orden), asc(colecciones.nombre)),
    db
      .select({ id: insumos.id, nombre: insumos.nombre, unidad: insumos.unidad })
      .from(insumos)
      .where(eq(insumos.activo, true))
      .orderBy(asc(insumos.nombre)),
    db.select().from(comprasInsumos),
  ]);

  const costos = costosPorUnidad(compras);

  return {
    // Van también los desactivados: si faltara el tipo del producto, el selector mostraría otro y al guardar se lo cambiaría.
    tipos: listaTipos.map(({ id, nombre, activo }) => ({
      id,
      nombre: activo ? nombre : `${nombre} (desactivado)`,
    })),
    colecciones: listaColecciones,
    insumos: listaInsumos.map((insumo) => ({
      ...insumo,
      costo: costos.get(insumo.id) ?? null,
    })),
  };
}
