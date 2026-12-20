import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { comprasInsumos, insumos } from "@/lib/db/schema";
import { costosPorUnidad } from "@/lib/negocio/costos";
import { formatoPesos } from "@/lib/negocio/dinero";
import styles from "@/app/panel/(privado)/comun.module.css";
export const metadata: Metadata = { title: "Insumos — Panel Benn Aura" };

export default async function InsumosPage({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string }>;
}) {
  const [filas, compras, parametros] = await Promise.all([
    db.select().from(insumos).orderBy(asc(insumos.nombre)),
    db.select().from(comprasInsumos),
    searchParams,
  ]);
  const costos = costosPorUnidad(compras);
  return (
    <div className={styles.contenedor}>
      <header>
        <div>
          <h1>Insumos</h1>
          <p>Materiales y packaging para tus velas.</p>
        </div>
        <Link className={styles.boton} href="/panel/insumos/nuevo">
          Nuevo insumo
        </Link>
      </header>
      {parametros.aviso ? (
        <p className={styles.aviso}>{parametros.aviso}</p>
      ) : null}
      <div className={styles.acciones}>
        <Link href="/panel/insumos/compras">Ver y cargar compras</Link>
      </div>
      <div className={styles.tabla}>
        <table>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Categoría</th>
              <th>Unidad</th>
              <th>Stock</th>
              <th>Costo actual</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {filas.map((insumo) => (
              <tr key={insumo.id}>
                <td>
                  {insumo.nombre}
                  {!insumo.activo ? <small>Desactivado</small> : null}
                </td>
                <td>
                  {insumo.categoria === "material" ? "Material" : "Packaging"}
                </td>
                <td>{insumo.unidad}</td>
                <td
                  className={
                    insumo.stock <= insumo.stockMinimo && insumo.stockMinimo > 0
                      ? styles.bajo
                      : ""
                  }
                >
                  {insumo.stock}
                </td>
                <td>
                  {costos.has(insumo.id)
                    ? `${formatoPesos(costos.get(insumo.id)!)} / ${insumo.unidad}`
                    : "Sin compras"}
                </td>
                <td>
                  <Link href={`/panel/insumos/${insumo.id}`}>Editar</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
