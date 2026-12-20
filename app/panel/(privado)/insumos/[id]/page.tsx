import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { insumos } from "@/lib/db/schema";
import { desactivarInsumo, editarInsumo } from "../actions";
import styles from "@/app/panel/(privado)/comun.module.css";
export const metadata: Metadata = { title: "Editar insumo — Panel Benn Aura" };
export default async function EditarInsumo({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ id }, { error }] = await Promise.all([params, searchParams]);
  const fila = (
    await db
      .select()
      .from(insumos)
      .where(eq(insumos.id, Number(id)))
      .limit(1)
  )[0];
  if (!fila) notFound();
  const editar = editarInsumo.bind(null, fila.id);
  const desactivar = desactivarInsumo.bind(null, fila.id);
  return (
    <div className={styles.contenedor}>
      <Link href="/panel/insumos">← Insumos</Link>
      <h1>Editar insumo</h1>
      {error ? <p role="alert">{error}</p> : null}
      <form action={editar} className={styles.form}>
        <label>
          Nombre
          <input name="nombre" defaultValue={fila.nombre} required />
        </label>
        <label>
          Categoría
          <select name="categoria" defaultValue={fila.categoria}>
            <option value="material">Material</option>
            <option value="packaging">Packaging</option>
          </select>
        </label>
        <label>
          Unidad
          <input name="unidad" defaultValue={fila.unidad} required />
        </label>
        <label>
          Stock mínimo
          <input
            name="stockMinimo"
            type="number"
            min="0"
            step="any"
            defaultValue={fila.stockMinimo}
            required
          />
        </label>
        <button className={styles.boton}>Guardar cambios</button>
      </form>
      {fila.activo ? (
        <form action={desactivar}>
          <button className={styles.botonSecundario}>Desactivar insumo</button>
        </form>
      ) : null}
    </div>
  );
}
