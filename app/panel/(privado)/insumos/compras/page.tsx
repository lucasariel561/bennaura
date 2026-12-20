import { asc, desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { comprasInsumos, insumos } from "@/lib/db/schema";
import { formatoPesos, hoyMendoza } from "@/lib/negocio/dinero";
import { borrarCompra, guardarCompra } from "../actions";
import styles from "@/app/panel/(privado)/comun.module.css";
import { BotonEliminarCompra } from "./BotonEliminarCompra";

export const metadata: Metadata = {
  title: "Compras de insumos — Panel Benn Aura",
};
const formatoCantidad = (valor: number) =>
  new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 }).format(valor);

export default async function ComprasPage({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string; error?: string }>;
}) {
  const [lista, compras, parametros] = await Promise.all([
    db
      .select()
      .from(insumos)
      .where(eq(insumos.activo, true))
      .orderBy(asc(insumos.nombre)),
    db
      .select({
        id: comprasInsumos.id,
        fecha: comprasInsumos.fecha,
        cantidad: comprasInsumos.cantidad,
        precio: comprasInsumos.precioTotal,
        nombre: insumos.nombre,
        unidad: insumos.unidad,
      })
      .from(comprasInsumos)
      .innerJoin(insumos, eq(comprasInsumos.insumoId, insumos.id))
      .orderBy(desc(comprasInsumos.fecha), desc(comprasInsumos.id)),
    searchParams,
  ]);
  return (
    <div className={styles.contenedor}>
      <Link href="/panel/insumos">← Insumos</Link>
      <h1>Compras de insumos</h1>
      {parametros.error ? <p role="alert">{parametros.error}</p> : null}
      {parametros.aviso ? (
        <p className={styles.aviso}>{parametros.aviso}</p>
      ) : null}
      <form action={guardarCompra} className={styles.form}>
        <label>
          Fecha
          <input
            name="fecha"
            type="date"
            defaultValue={hoyMendoza()}
            required
          />
        </label>
        <label>
          Insumo
          <select name="insumoId" required>
            {lista.map((i) => (
              <option value={i.id} key={i.id}>
                {i.nombre}
              </option>
            ))}
          </select>
        </label>
        <label>
          Cantidad
          <input
            name="cantidad"
            type="number"
            min="0"
            step="any"
            required
          />
        </label>
        <label>
          Precio total
          <input
            name="precioTotal"
            type="number"
            min="0"
            step="1"
            required
          />
        </label>
        <label>
          Notas
          <input name="notas" />
        </label>
        <button className={`${styles.boton} ${styles.guardarCompra}`}>
          Guardar compra
        </button>
      </form>
      {compras.length === 0 ? (
        <p className={styles.vacio}>Todavía no cargaste compras.</p>
      ) : (
        <div className={styles.tabla}>
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Insumo</th>
                <th>Cantidad</th>
                <th>Precio</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {compras.map((compra) => {
                const borrar = borrarCompra.bind(null, compra.id);
                return (
                  <tr key={compra.id}>
                    <td>{compra.fecha.split("-").reverse().join("/")}</td>
                    <td>{compra.nombre}</td>
                    <td>
                      {formatoCantidad(compra.cantidad)} {compra.unidad}
                    </td>
                    <td>{formatoPesos(compra.precio)}</td>
                    <td>
                      <form action={borrar}>
                        <BotonEliminarCompra
                          cantidad={compra.cantidad}
                          unidad={compra.unidad}
                        />
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
