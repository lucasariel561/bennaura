import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import comun from "@/app/panel/(privado)/comun.module.css";
import { db } from "@/lib/db";
import {
  fotos,
  productoColecciones,
  productos,
  recetaItems,
} from "@/lib/db/schema";
import {
  desactivarProducto,
  guardarProducto,
  registrarProduccion,
} from "../actions";
import { FormularioProducto } from "../FormularioProducto";
import { GestorFotos } from "../GestorFotos";
import { cargarOpciones } from "../opciones";
import styles from "../productos.module.css";

export const metadata: Metadata = {
  title: "Editar producto — Panel Benn Aura",
};

export default async function EditarProductoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aviso?: string; error?: string }>;
}) {
  const [{ id }, { aviso, error }] = await Promise.all([params, searchParams]);
  const numero = Number(id);
  if (!Number.isInteger(numero) || numero <= 0) notFound();

  const [filas, receta, enColecciones, opciones, susFotos] = await Promise.all([
    db.select().from(productos).where(eq(productos.id, numero)).limit(1),
    db
      .select({
        insumoId: recetaItems.insumoId,
        cantidad: recetaItems.cantidad,
      })
      .from(recetaItems)
      .where(eq(recetaItems.productoId, numero))
      .orderBy(asc(recetaItems.id)),
    db
      .select({ coleccionId: productoColecciones.coleccionId })
      .from(productoColecciones)
      .where(eq(productoColecciones.productoId, numero)),
    cargarOpciones(),
    db
      .select({ id: fotos.id, url: fotos.url, alt: fotos.alt })
      .from(fotos)
      .where(eq(fotos.productoId, numero))
      .orderBy(asc(fotos.orden), asc(fotos.id)),
  ]);

  const producto = filas[0];
  if (!producto || !producto.activo) notFound();

  const guardar = guardarProducto.bind(null, producto.id);
  const producir = registrarProduccion.bind(null, producto.id);
  const desactivar = desactivarProducto.bind(null, producto.id);

  return (
    <div className={comun.contenedor}>
      <Link href="/panel/productos">← Productos</Link>
      <h1>{producto.nombre}</h1>
      {aviso ? <p className={comun.aviso}>{aviso}</p> : null}
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}

      <FormularioProducto
        accion={guardar}
        esNuevo={false}
        inicial={{
          nombre: producto.nombre,
          slug: producto.slug,
          tipoId: String(producto.tipoId),
          descripcion: producto.descripcion,
          loQueTrae: producto.loQueTrae,
          precioVenta: String(producto.precioVenta),
          margen: String(Math.round(producto.margenObjetivo * 100)),
          stock: String(producto.stock),
          visible: producto.visible,
          sinStock: producto.sinStock,
          colecciones: enColecciones.map((fila) => fila.coleccionId),
          receta: receta.map((item) => ({
            insumoId: item.insumoId,
            cantidad: String(item.cantidad),
          })),
        }}
        {...opciones}
      />

      <GestorFotos productoId={producto.id} fotos={susFotos} />

      <section className={styles.caja} style={{ marginTop: 20 }}>
        <h2>Registrar producción</h2>
        <p className={styles.ayuda}>
          Suma las unidades al stock del producto y descuenta de los insumos lo
          que lleva la receta.
        </p>
        <form action={producir} className={styles.produccion}>
          <label className={styles.campo}>
            Unidades hechas
            <input name="unidades" type="number" min="1" step="1" required />
          </label>
          <button className={comun.boton}>Registrar</button>
        </form>
      </section>

      <section className={styles.caja} style={{ marginTop: 20 }}>
        <h2>Desactivar</h2>
        <p className={styles.ayuda}>
          Lo saca del sitio y de las listas. Sus ventas viejas siguen mostrando
          el nombre.
        </p>
        <form action={desactivar}>
          <button className={comun.botonSecundario}>Desactivar producto</button>
        </form>
      </section>
    </div>
  );
}
